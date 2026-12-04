import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtemp, rm, writeFile, readdir, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createSession } from './whatsapp-worker.mjs';
async function harness(t, auth = async () => ({ state: {}, saveCreds() {} })) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'wa-test-'));
  const sockets = [];
  const session = createSession({ sessionDir: dir, useMultiFileAuthState: auth, makeWASocket: () => { const sock = { ev: new EventEmitter(), end() {}, async logout() {}, user: { id: '551100000000:1@s.whatsapp.net' } }; sockets.push(sock); return sock; }, DisconnectReason: { loggedOut: 401 }, Browsers: { ubuntu: () => ['Ubuntu', 'Chrome', '22.04'] }, QRCode: { toDataURL: async text => 'data:image/png;base64,' + text }, logger: {} });
  t.after(async () => { await session.disconnect(); await rm(dir, { recursive: true, force: true }); });
  return { session, sockets };
}
const tick = () => new Promise(resolve => setImmediate(resolve));
test('QR and connected status come from the same session', async t => {
  const { session, sockets } = await harness(t);
  await session.connect();
  assert.equal(session.snapshot().status, 'CONNECTING');
  sockets[0].ev.emit('connection.update', { qr: 'test-qr' }); await tick();
  assert.equal(session.snapshot().status, 'SCAN_QR');
  assert.ok(session.snapshot().qrCodeDataUrl.startsWith('data:image/png;base64,'));
  sockets[0].ev.emit('connection.update', { connection: 'open' });
  assert.equal(session.snapshot().status, 'CONNECTED');
  assert.equal(session.snapshot().qrCodeDataUrl, null);
});
test('old socket events cannot erase a new QR after reset', async t => {
  const { session, sockets } = await harness(t);
  await session.connect(); await session.connect(true);
  sockets[1].ev.emit('connection.update', { qr: 'new' }); await tick();
  sockets[0].ev.emit('connection.update', { connection: 'close' });
  assert.equal(session.snapshot().status, 'SCAN_QR');
});
test('initialization errors are visible and disconnected sends fail', async t => {
  const { session } = await harness(t, async () => { throw new Error('auth failed'); });
  await assert.rejects(session.connect(), /auth failed/);
  assert.equal(session.snapshot().error, 'auth failed');
  await assert.rejects(session.send('551100000000', 'test'), /desconectado/);
});
test('passes latest WA Web version to makeWASocket when provided', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'wa-ver-'));
  let receivedOpts = null;
  const session = createSession({
    sessionDir: dir,
    useMultiFileAuthState: async () => ({ state: {}, saveCreds() {} }),
    fetchLatestBaileysVersion: async () => ({ version: [2, 3000, 1056491763], isLatest: true }),
    makeWASocket: opts => {
      receivedOpts = opts;
      return { ev: new EventEmitter(), end() {}, async logout() {} };
    },
    DisconnectReason: { loggedOut: 401, restartRequired: 515 },
    Browsers: { ubuntu: () => ['Ubuntu', 'Chrome', '22.04'] },
    QRCode: { toDataURL: async text => 'data:image/png;base64,' + text },
    logger: {},
  });
  t.after(async () => { await session.disconnect(); await rm(dir, { recursive: true, force: true }); });
  await session.connect();
  assert.deepEqual(receivedOpts?.version, [2, 3000, 1056491763]);
});
test('forceReset clears files inside sessionDir without removing the mount directory itself', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'wa-mount-'));
  await writeFile(path.join(dir, 'creds.json'), '{}');
  const beforeIno = (await stat(dir)).ino;
  const session = createSession({
    sessionDir: dir,
    useMultiFileAuthState: async () => ({ state: {}, saveCreds() {} }),
    makeWASocket: () => ({ ev: new EventEmitter(), end() {}, async logout() {} }),
    DisconnectReason: { loggedOut: 401, restartRequired: 515 },
    Browsers: { ubuntu: () => ['Ubuntu', 'Chrome', '22.04'] },
    QRCode: { toDataURL: async text => 'data:image/png;base64,' + text },
    logger: {},
  });
  t.after(async () => { await session.disconnect(); await rm(dir, { recursive: true, force: true }); });
  await session.connect(true);
  const afterStat = await stat(dir);
  assert.equal(afterStat.ino, beforeIno);
  assert.deepEqual(await readdir(dir), []);
});
test('queued messages persist across forceReset and flush automatically on open', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'wa-queue-'));
  const sent = [];
  const sockets = [];
  const session = createSession({
    sessionDir: dir,
    watchdogIntervalMs: 0,
    useMultiFileAuthState: async () => ({ state: {}, saveCreds() {} }),
    makeWASocket: () => {
      const sock = {
        ev: new EventEmitter(),
        end() {},
        async logout() {},
        user: { id: '5511961053353:1@s.whatsapp.net' },
        async onWhatsApp(n) { return [{ exists: true, jid: `${n}@s.whatsapp.net` }]; },
        async sendMessage(jid, payload) { sent.push({ jid, text: payload.text }); },
      };
      sockets.push(sock);
      return sock;
    },
    DisconnectReason: { loggedOut: 401, restartRequired: 515 },
    Browsers: { ubuntu: () => ['Ubuntu', 'Chrome', '22.04'] },
    QRCode: { toDataURL: async text => 'data:image/png;base64,' + text },
    logger: {},
  });
  t.after(async () => { await session.disconnect(); await rm(dir, { recursive: true, force: true }); });
  const queued = await session.send('11999998888', 'Ola cotacao', { queue: true });
  assert.equal(queued.success, true);
  assert.equal(queued.queued, true);
  assert.equal(session.snapshot().queuedCount, 1);
  await session.connect(true);
  assert.equal(session.snapshot().queuedCount, 1);
  sockets[0].ev.emit('connection.update', { connection: 'open' });
  await new Promise(r => setTimeout(r, 50));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].jid, '5511999998888@s.whatsapp.net');
  assert.equal(sent[0].text, 'Ola cotacao');
  assert.equal(session.snapshot().queuedCount, 0);
});
test('sent messages are kept so Baileys can resend them on decryption retry (no "Aguardando mensagem")', async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'wa-retry-'));
  let opts = null;
  const sockets = [];
  const session = createSession({
    sessionDir: dir,
    watchdogIntervalMs: 0,
    useMultiFileAuthState: async () => ({ state: { creds: {}, keys: {} }, saveCreds() {} }),
    makeCacheableSignalKeyStore: keys => ({ cached: true, keys }),
    makeWASocket: o => {
      opts = o;
      const sock = {
        ev: new EventEmitter(), end() {}, async logout() {},
        user: { id: '5511961053353:1@s.whatsapp.net' },
        async onWhatsApp(n) { return [{ exists: true, jid: `${n}@s.whatsapp.net` }]; },
        async sendMessage(jid, payload) { return { key: { id: 'MSG1', remoteJid: jid, fromMe: true }, message: { conversation: payload.text } }; },
      };
      sockets.push(sock);
      return sock;
    },
    DisconnectReason: { loggedOut: 401, restartRequired: 515 },
    Browsers: { ubuntu: () => ['Ubuntu', 'Chrome', '22.04'] },
    QRCode: { toDataURL: async text => 'data:image/png;base64,' + text },
    logger: {},
  });
  t.after(async () => { await session.disconnect(); await rm(dir, { recursive: true, force: true }); });
  await session.connect();
  assert.equal(opts.auth.keys.cached, true);
  assert.equal(typeof opts.getMessage, 'function');
  assert.ok(opts.msgRetryCounterCache);
  assert.equal(opts.shouldIgnoreJid('status@broadcast'), true);
  assert.equal(opts.shouldIgnoreJid('5511999998888@s.whatsapp.net'), false);
  sockets[0].ev.emit('connection.update', { connection: 'open' });
  await session.send('11999998888', 'Sua cotacao');
  assert.deepEqual(await opts.getMessage({ id: 'MSG1' }), { conversation: 'Sua cotacao' });
  assert.equal(await opts.getMessage({ id: 'UNKNOWN' }), undefined);
});
