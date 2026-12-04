import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const OUTBOX_FILENAME = 'pending-outbox.json';
const MAX_QUEUE_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_QUEUE_ATTEMPTS = 5;
// Store of recently sent messages. Baileys needs it (getMessage) to re-encrypt and resend
// a message when the recipient's phone could not decrypt it. Without it the recipient is
// stuck forever on "Aguardando mensagem" / "Waiting for this message".
const SENT_STORE_FILENAME = 'sent-messages.json';
const MAX_SENT_STORE = 2000;
const MAX_SENT_STORE_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function createRetryCounterCache() {
  const map = new Map();
  return {
    get: (key) => map.get(key),
    set: (key, value) => { map.set(key, value); if (map.size > 5000) map.delete(map.keys().next().value); },
    del: (key) => { map.delete(key); },
    flushAll: () => { map.clear(); },
  };
}

export function shouldIgnoreJid(jid) {
  const value = String(jid || '');
  return value === 'status@broadcast' || value.endsWith('@broadcast') || value.endsWith('@newsletter');
}

async function clearSessionDir(sessionDir) {
  await fs.mkdir(sessionDir, { recursive: true });
  const entries = await fs.readdir(sessionDir).catch(() => []);
  await Promise.all(
    entries
      .filter((entry) => entry !== OUTBOX_FILENAME)
      .map((entry) => fs.rm(path.join(sessionDir, entry), { recursive: true, force: true }))
  );
}

async function hasStoredCredentials(sessionDir) {
  try {
    await fs.access(path.join(sessionDir, 'creds.json'));
    return true;
  } catch {
    return false;
  }
}

export function createSession({
  makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  DisconnectReason,
  Browsers,
  QRCode,
  logger,
  sessionDir,
  watchdogIntervalMs = 30000,
}) {
  let socket, pending, retry, watchdog, generation = 0;
  let consecutiveFailures = 0;
  let flushingOutbox = false;
  let status = {
    status: 'DISCONNECTED',
    qrCodeDataUrl: null,
    phoneNumber: null,
    error: null,
    queuedCount: 0,
    connectedSince: null,
  };

  const outboxPath = path.join(sessionDir, OUTBOX_FILENAME);
  const sentStorePath = path.join(sessionDir, SENT_STORE_FILENAME);
  const msgRetryCounterCache = createRetryCounterCache();
  let sentStore = null;
  let sentStoreSaveTimer = null;

  async function loadSentStore() {
    if (sentStore) return sentStore;
    sentStore = new Map();
    try {
      const parsed = JSON.parse(await fs.readFile(sentStorePath, 'utf-8'));
      const now = Date.now();
      for (const item of Array.isArray(parsed) ? parsed : []) {
        if (item?.id && item.message && now - (item.ts || 0) < MAX_SENT_STORE_AGE_MS) sentStore.set(item.id, item);
      }
    } catch {}
    return sentStore;
  }

  function scheduleSentStoreSave() {
    if (sentStoreSaveTimer) return;
    sentStoreSaveTimer = setTimeout(async () => {
      sentStoreSaveTimer = null;
      try {
        await fs.mkdir(sessionDir, { recursive: true });
        await fs.writeFile(sentStorePath, JSON.stringify([...(sentStore || new Map()).values()]), 'utf-8');
      } catch (err) {
        console.warn('[WA] Nao foi possivel salvar o historico de mensagens enviadas:', err?.message || err);
      }
    }, 1000);
    if (typeof sentStoreSaveTimer.unref === 'function') sentStoreSaveTimer.unref();
  }

  async function rememberSentMessage(sent) {
    const id = sent?.key?.id;
    if (!id || !sent.message) return;
    const store = await loadSentStore();
    store.set(id, { id, remoteJid: sent.key.remoteJid, message: sent.message, ts: Date.now() });
    while (store.size > MAX_SENT_STORE) store.delete(store.keys().next().value);
    scheduleSentStoreSave();
  }

  async function getStoredMessage(key) {
    if (!key?.id) return undefined;
    const store = await loadSentStore();
    const item = store.get(key.id);
    if (!item) {
      console.warn(`[WA] Destinatario pediu reenvio da mensagem ${key.id}, mas ela nao esta no historico local.`);
      return undefined;
    }
    console.log(`[WA] Reenviando mensagem ${key.id} a pedido do destinatario (retry de criptografia).`);
    return item.message;
  }

  async function readOutbox() {
    try {
      const raw = await fs.readFile(outboxPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async function writeOutbox(items) {
    await fs.mkdir(sessionDir, { recursive: true });
    await fs.writeFile(outboxPath, JSON.stringify(items, null, 2), 'utf-8');
    status.queuedCount = items.length;
  }

  async function enqueueMessage(phone, message) {
    const items = await readOutbox();
    const now = Date.now();
    const fresh = items.filter((item) => now - (item.createdAt || 0) < MAX_QUEUE_AGE_MS);
    fresh.push({
      id: `msg-${now}-${Math.random().toString(36).slice(2, 8)}`,
      phone: String(phone),
      message: String(message),
      createdAt: now,
      attempts: 0,
    });
    await writeOutbox(fresh);
    return fresh.length;
  }

  function scheduleReconnect(delayMs) {
    clearTimeout(retry);
    retry = setTimeout(() => {
      retry = null;
      connect().catch(() => {});
    }, delayMs);
    if (typeof retry.unref === 'function') retry.unref();
  }

  function getBackoffMs() {
    const steps = [2000, 5000, 10000, 20000, 30000];
    const idx = Math.min(consecutiveFailures, steps.length - 1);
    return steps[idx];
  }

  const snapshot = () => ({ ...status });

  async function sendNow(phone, message) {
    if (status.status !== 'CONNECTED' || !socket) {
      throw new Error('WhatsApp desconectado. Escaneie o QR Code no painel.');
    }
    let number = String(phone).replace(/\D/g, '');
    if (!number) throw new Error('Telefone invalido.');
    if (number.length === 10 || number.length === 11) number = '55' + number;
    let jid = number + '@s.whatsapp.net';
    const numbers = [number];
    if (number.startsWith('55') && number.length === 13) numbers.push(number.slice(0, 4) + number.slice(5));
    else if (number.startsWith('55') && number.length === 12) numbers.push(number.slice(0, 4) + '9' + number.slice(4));
    for (const candidate of numbers) {
      try {
        const found = await socket.onWhatsApp(candidate);
        if (found?.[0]?.exists) {
          jid = found[0].jid;
          break;
        }
      } catch {}
    }
    const sent = await socket.sendMessage(jid, { text: message });
    await rememberSentMessage(sent).catch(() => {});
    return { success: true };
  }

  async function flushOutbox() {
    if (flushingOutbox || status.status !== 'CONNECTED' || !socket) return;
    flushingOutbox = true;
    try {
      const items = await readOutbox();
      if (items.length === 0) {
        status.queuedCount = 0;
        return;
      }
      const now = Date.now();
      const remaining = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (now - (item.createdAt || 0) >= MAX_QUEUE_AGE_MS) continue;
        if (status.status !== 'CONNECTED' || !socket) {
          remaining.push(...items.slice(i));
          break;
        }
        try {
          await sendNow(item.phone, item.message);
          console.log(`[WA] Mensagem da fila entregue com sucesso para ${item.phone}`);
          if (i < items.length - 1) {
            await new Promise((r) => setTimeout(r, 1200));
          }
        } catch (err) {
          const attempts = (item.attempts || 0) + 1;
          console.warn(`[WA] Falha ao reenviar mensagem da fila (${attempts}/${MAX_QUEUE_ATTEMPTS}) para ${item.phone}:`, err?.message || err);
          if (attempts < MAX_QUEUE_ATTEMPTS) {
            remaining.push({ ...item, attempts });
          }
        }
      }
      await writeOutbox(remaining);
    } finally {
      flushingOutbox = false;
    }
  }

  async function stop(logout = false) {
    generation++;
    clearTimeout(retry);
    retry = null;
    const old = socket;
    socket = null;
    pending = null;
    const currentQueueCount = status.queuedCount;
    sentStore = null;
    msgRetryCounterCache.flushAll();
    status = {
      status: 'DISCONNECTED',
      qrCodeDataUrl: null,
      phoneNumber: null,
      error: null,
      queuedCount: currentQueueCount,
      connectedSince: null,
    };
    if (old) {
      if (logout) {
        try {
          await old.logout();
        } catch {}
      }
      old.end(undefined);
    }
  }

  async function connect(forceReset = false) {
    if (forceReset) {
      consecutiveFailures = 0;
      await stop();
      await clearSessionDir(sessionDir);
    }
    if (socket || pending) return pending;
    const current = ++generation;
    const currentQueue = (await readOutbox()).length;
    status = {
      status: 'CONNECTING',
      qrCodeDataUrl: null,
      phoneNumber: null,
      error: null,
      queuedCount: currentQueue,
      connectedSince: null,
    };
    pending = (async () => {
      await fs.mkdir(sessionDir, { recursive: true });
      const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
      let version;
      if (typeof fetchLatestBaileysVersion === 'function') {
        try {
          const latest = await fetchLatestBaileysVersion();
          if (Array.isArray(latest?.version)) version = latest.version;
        } catch (err) {
          console.warn('[WA] Nao foi possivel consultar a versao mais recente do WhatsApp Web:', err?.message || err);
        }
      }
      if (current !== generation) return;
      const auth = typeof makeCacheableSignalKeyStore === 'function' && state?.keys
        ? { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) }
        : state;
      const sock = makeWASocket({
        auth,
        ...(version ? { version } : {}),
        logger,
        browser: Browsers.ubuntu('Chrome'),
        syncFullHistory: false,
        markOnlineOnConnect: false,
        msgRetryCounterCache,
        getMessage: getStoredMessage,
        shouldIgnoreJid,
        keepAliveIntervalMs: 25000,
        defaultQueryTimeoutMs: 60000,
        retryRequestDelayMs: 2000,
        connectTimeoutMs: 25000,
      });
      socket = sock;
      sock.ev.on('creds.update', saveCreds);
      sock.ev.on('connection.update', async ({ qr, connection, lastDisconnect }) => {
        if (current !== generation) return;
        try {
          if (qr) {
            const image = await QRCode.toDataURL(qr, { width: 340, margin: 2 });
            if (current !== generation) return;
            consecutiveFailures = 0;
            status = {
              status: 'SCAN_QR',
              qrCodeDataUrl: image,
              phoneNumber: null,
              error: null,
              queuedCount: status.queuedCount,
              connectedSince: null,
            };
          }
          if (connection === 'open') {
            consecutiveFailures = 0;
            status = {
              status: 'CONNECTED',
              qrCodeDataUrl: null,
              phoneNumber: (sock.user?.id || '').split(':')[0].split('@')[0],
              error: null,
              queuedCount: status.queuedCount,
              connectedSince: new Date().toISOString(),
            };
            console.log(`[WA] Conectado com sucesso (${status.phoneNumber || 'loja'})`);
            flushOutbox().catch((err) => console.warn('[WA] Erro ao processar fila pendente:', err?.message || err));
          } else if (connection === 'close') {
            socket = null;
            pending = null;
            generation++;
            const code = lastDisconnect?.error?.output?.statusCode;
            const errMsg = lastDisconnect?.error?.message || '';
            const isLoggedOut = code === DisconnectReason.loggedOut || code === 401;
            const isRestartRequired = code === DisconnectReason.restartRequired || code === 515;
            const isQrExpired = code === 408 && errMsg.includes('QR refs attempts ended');
            if (!isQrExpired) {
              console.warn('[WA] Conexao encerrada:', { code, message: errMsg });
            }
            status = {
              status: 'DISCONNECTED',
              qrCodeDataUrl: null,
              phoneNumber: null,
              error: isLoggedOut
                ? 'Sessao encerrada pelo celular. Escaneie o novo QR Code para reconectar.'
                : isRestartRequired
                ? 'Finalizando pareamento... reconectando.'
                : isQrExpired
                ? 'Atualizando QR Code...'
                : 'Conexao oscilou. Reconectando automaticamente...',
              queuedCount: status.queuedCount,
              connectedSince: null,
            };
            if (isLoggedOut) {
              consecutiveFailures = 0;
              await clearSessionDir(sessionDir);
              scheduleReconnect(2000);
            } else if (isRestartRequired) {
              consecutiveFailures = 0;
              scheduleReconnect(1000);
            } else if (isQrExpired) {
              consecutiveFailures = 0;
              scheduleReconnect(4000);
            } else {
              consecutiveFailures++;
              scheduleReconnect(getBackoffMs());
            }
          }
        } catch (err) {
          status.error = err.message;
        }
      });
    })().catch((err) => {
      if (current === generation) {
        socket = null;
        pending = null;
        consecutiveFailures++;
        status = {
          status: 'DISCONNECTED',
          qrCodeDataUrl: null,
          phoneNumber: null,
          error: err.message,
          queuedCount: status.queuedCount,
          connectedSince: null,
        };
        scheduleReconnect(getBackoffMs());
      }
      throw err;
    });
    return pending;
  }

  // Self-healing watchdog: if creds exist or session dropped without active timer, reconnect automatically
  if (watchdogIntervalMs > 0) {
    watchdog = setInterval(async () => {
      try {
        if (status.status === 'CONNECTED' && socket) {
          if (status.queuedCount > 0) await flushOutbox();
          return;
        }
        if (!socket && !pending && !retry) {
          const hasCreds = await hasStoredCredentials(sessionDir);
          if (hasCreds || status.status === 'DISCONNECTED') {
            console.log('[WA Watchdog] Reconectando sessao automaticamente...');
            connect().catch(() => {});
          }
        }
      } catch {}
    }, watchdogIntervalMs);
    if (typeof watchdog.unref === 'function') watchdog.unref();
  }

  return {
    snapshot,
    connect,
    flushOutbox,
    async disconnect() {
      clearInterval(watchdog);
      watchdog = null;
      await stop(true);
      await clearSessionDir(sessionDir);
    },
    async send(phone, message, options = {}) {
      const queueIfDisconnected = Boolean(options?.queue);
      if (status.status !== 'CONNECTED' || !socket) {
        if (queueIfDisconnected) {
          const queuedCount = await enqueueMessage(phone, message);
          console.log(`[WA] WhatsApp temporariamente indisponivel. Mensagem para ${phone} salva na fila (${queuedCount} pendente(s)).`);
          return { success: true, queued: true, queuedCount };
        }
        throw new Error('WhatsApp desconectado. Escaneie o QR Code no painel.');
      }
      try {
        return await sendNow(phone, message);
      } catch (err) {
        if (queueIfDisconnected) {
          const queuedCount = await enqueueMessage(phone, message);
          console.warn(`[WA] Erro transitorio ao enviar para ${phone}; salva na fila (${queuedCount}):`, err?.message || err);
          return { success: true, queued: true, queuedCount };
        }
        throw err;
      }
    },
  };
}

async function main() {
  process.on('unhandledRejection', (reason) => {
    console.error('[WA] Unhandled rejection (processo mantido ativo):', reason);
  });
  process.on('uncaughtException', (err) => {
    console.error('[WA] Uncaught exception (processo mantido ativo):', err);
  });

  const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, makeCacheableSignalKeyStore, DisconnectReason, Browsers } = await import('@whiskeysockets/baileys');
  const { default: QRCode } = await import('qrcode');
  const { default: pino } = await import('pino');
  const session = createSession({
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    DisconnectReason,
    Browsers,
    QRCode,
    logger: pino({ level: 'warn' }),
    sessionDir: process.env.WA_SESSION_DIR || path.resolve('.whatsapp-session'),
  });
  const secret = process.env.WA_API_SECRET || 'mundoapple2024';
  http.createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    const respond = (code, body) => { res.statusCode = code; res.end(JSON.stringify(body)); };
    if (req.url === '/health') return respond(200, { success: true, status: session.snapshot().status });
    if (req.headers['x-api-key'] !== secret) return respond(401, { success: false, error: 'Unauthorized' });
    try {
      if (req.method === 'GET' && req.url === '/status') return respond(200, { success: true, ...session.snapshot() });
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 65536) return respond(413, { success: false }); }
      const body = raw ? JSON.parse(raw) : {};
      if (req.method === 'POST' && req.url === '/connect') {
        await session.connect(Boolean(body.forceReset));
        return respond(200, { success: true, ...session.snapshot() });
      }
      if (req.method === 'POST' && req.url === '/disconnect') {
        await session.disconnect();
        return respond(200, { success: true, ...session.snapshot() });
      }
      if (req.method === 'POST' && req.url === '/send') {
        if (!body.phone || !body.message) return respond(400, { success: false, error: 'Telefone e mensagem obrigatorios.' });
        return respond(200, await session.send(body.phone, body.message, { queue: Boolean(body.queue) }));
      }
      respond(404, { success: false, error: 'Not found' });
    } catch (err) { respond(503, { success: false, error: err.message }); }
  }).listen(Number(process.env.PORT || 3001), '0.0.0.0');
  session.connect().catch(err => console.error('WhatsApp initialization:', err.message));
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(err => { console.error(err); process.exitCode = 1; });
