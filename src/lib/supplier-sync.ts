import { fetchSupplierItems, SupplierItem } from "./supplier-feed";
import { readSyncStatus, writeSyncStatus } from "./supplier-status";
import { products as baseProducts } from "@/data/products";
import { Product, ProductVariant } from "@/types/product";
import { saveOverrides, getProductOverrides } from "./products-store";
import { calculateProductMargin } from "./pricing/margins";

export interface SupplierSyncResult {
  success: boolean;
  timestamp: string;
  brasiliaDate?: string;
  totalSupplierItems: number;
  novoLacradoItems?: number;
  matchedProductsCount: number;
  updatedVariantsCount: number;
  errors?: string[];
  lastSuccessfulAt?: string;
  intervalMs?: number;
}

declare global {
  var __lastSupplierSync: SupplierSyncResult | undefined;
  var __syncInProgress: boolean | undefined;
}

/**
 * Returns current date (YYYY-MM-DD) and hour (0-23) in America/Sao_Paulo (UTC-3).
 */
export function getBrasiliaNow(date: Date = new Date()): { dateStr: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const hourNum = Number(get("hour")) % 24;
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    hour: hourNum,
    minute: Number(get("minute")),
  };
}

function normCompact(str?: string): string {
  if (!str) return "";
  return str
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]/g, "");
}

function normSpace(str?: string): string {
  if (!str) return "";
  return str
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/["""″']/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeCanonicalColor(color?: string): string {
  const s = normSpace(color);
  if (!s || s === "-" || s === "PADRAO" || s === "DEFAULT") return "";
  const c = normCompact(s);

  if (c.includes("NIGHTSKY") || c.includes("CEUNOTURNO")) return "NIGHT_SKY";
  if (c.includes("BURGUNDY") || c.includes("BORDO")) return "BURGUNDY";
  if (c.includes("GLACIER")) return "GLACIER";
  if (c.includes("BRONZE")) return "BRONZE";
  if (c.includes("DESERT") || c.includes("DESERTO")) return "DESERT";
  if (c.includes("NATURAL")) return "NATURAL";
  if (c.includes("SPACEBLACK") || c.includes("PRETOESPACIAL")) return "SPACE_BLACK";
  if (c.includes("SPACEGRAY") || c.includes("SPACEGREY") || c.includes("CINZAESPACIAL") || c.includes("CHARCOAL")) return "SPACE_GRAY";
  if (c.includes("MIDNIGHT") || c.includes("MEIANOITE")) return "MIDNIGHT";
  if (c.includes("STARLIGHT") || c.includes("ESTELAR")) return "STARLIGHT";
  if (c.includes("SILVER") || c.includes("PRATA") || c.includes("PRATEAD")) return "SILVER";
  if (c.includes("BLACK") || c.includes("PRETO") || c.includes("PRETA") || c.includes("JETBLACK") || c.includes("TITANIOPRETO") || c.includes("PRETOTITANIO")) return "BLACK";
  if (c.includes("WHITE") || c.includes("BRANCO") || c.includes("BRANCA") || c.includes("STARWHITE") || c.includes("CLOUDWHITE")) return "WHITE";
  if (c.includes("ORANGE") || c.includes("LARANJA") || c.includes("COSMIC")) return "ORANGE";
  if (c.includes("LAVENDER") || c.includes("LAVANDA")) return "LAVENDER";
  if (c.includes("PURPLE") || c.includes("ROXO") || c.includes("INDIGO")) return "PURPLE";
  if (c.includes("SAGE") || c.includes("VERDEACINZENTADO")) return "SAGE";
  if (c.includes("GREEN") || c.includes("VERDE") || c.includes("TEAL")) return "GREEN";
  if (c.includes("GOLD") || c.includes("DOURAD")) return "GOLD";
  if (c.includes("PINK") || c.includes("ROSA") || c.includes("BLUSH")) return "PINK";
  if (c.includes("YELLOW") || c.includes("AMAREL") || c.includes("CITRUS")) return "YELLOW";
  if (c.includes("BLUE") || c.includes("AZUL") || c.includes("ULTRAMARIN")) return "BLUE";
  if (c.includes("RED") || c.includes("VERMELH")) return "RED";
  return c;
}

function colorsCompatible(variantColor: string, offerColor: string): boolean {
  const v = normalizeCanonicalColor(variantColor);
  const o = normalizeCanonicalColor(offerColor);
  if (!v || !o) return true;
  if (v === o) return true;
  // Allow common dark/light equivalences when vendor simplifies Space Black -> Black, Sage -> Green, Midnight -> Black
  if ((v === "SPACE_BLACK" && o === "BLACK") || (v === "BLACK" && o === "SPACE_BLACK")) return true;
  if ((v === "MIDNIGHT" && o === "BLACK") || (v === "BLACK" && o === "MIDNIGHT")) return true;
  if ((v === "SAGE" && o === "GREEN") || (v === "GREEN" && o === "SAGE")) return true;
  if ((v === "STARLIGHT" && o === "WHITE") || (v === "WHITE" && o === "STARLIGHT")) return true;
  if ((v === "SPACE_GRAY" && o === "BLACK") || (v === "BLACK" && o === "SPACE_GRAY")) return false;
  return false;
}

function extractScreenSize(text?: string): string {
  if (!text) return "";
  const m = text.match(/\b(11|12\.9|13|14|15|16|24)(?:\s*["”″]|\s*POL)/i);
  return m ? `${m[1]}"` : "";
}

function extractWatchMm(text?: string): string {
  if (!text) return "";
  const m = text.match(/\b(40|41|42|44|45|46|49)\s*MM\b/i);
  return m ? `${m[1]}MM` : "";
}

function extractConnectivity(text?: string): "CELLULAR" | "WIFI_OR_GPS" | "" {
  const s = normSpace(text);
  if (!s) return "";
  if (s.includes("CELLULAR") || s.includes("5G") || s.includes("LTE")) return "CELLULAR";
  if (s.includes("WI-FI") || s.includes("WIFI") || /\bGPS\b/.test(s)) return "WIFI_OR_GPS";
  return "";
}

function parseOfferCapacity(cap?: string): { ram: string; storage: string } {
  const s = normSpace(cap);
  if (!s || s === "-") return { ram: "", storage: "" };
  // Format "16/512GB" or "24/1TB" or "36/2TB"
  const slash = s.match(/^(\d+)\s*(?:GB)?\s*\/\s*(\d+)\s*(GB|TB)$/i);
  if (slash) {
    return {
      ram: `${slash[1]}GB`,
      storage: `${slash[2]}${slash[3].toUpperCase()}`,
    };
  }
  const single = s.match(/^(\d+)\s*(GB|TB)$/i);
  if (single) {
    return {
      ram: "",
      storage: `${single[1]}${single[2].toUpperCase()}`,
    };
  }
  return { ram: "", storage: normCompact(s) };
}

function normalizeMemToken(val?: string): string {
  if (!val) return "";
  const m = val.trim().match(/^(\d+)\s*(GB|TB)$/i);
  return m ? `${m[1]}${m[2].toUpperCase()}` : normCompact(val);
}

/**
 * Maps both site product names and API offer model names to an exact, unambiguous model key.
 */
export function resolveModelKey(name: string): string {
  const c = normCompact(name);

  // 1. Accessories (check before iPad/Mac/iPhone)
  if (c.includes("SMARTFOLIO")) return "SMART_FOLIO";
  if (c.includes("SMARTKEYBOARD")) return "SMART_KEYBOARD";
  if (c.includes("MAGICMOUSE3") || (c.includes("MAGICMOUSE") && c.includes("USBC"))) return "MAGIC_MOUSE_USBC";
  if (c.includes("MAGICMOUSE2") || c.includes("MAGICMOUSE")) return "MAGIC_MOUSE_2";
  if (c.includes("MAGICTRACKPAD")) return "MAGIC_TRACKPAD";
  if (c.includes("MAGICKEYBOARD") && c.includes("NUMERIC")) return "MAGIC_KEYBOARD_NUMERIC";
  if (c.includes("MAGICKEYBOARD") && c.includes("TOUCHID")) return "MAGIC_KEYBOARD_TOUCHID";
  if (c.includes("MAGICKEYBOARD") && c.includes("129")) return "MAGIC_KEYBOARD_129";
  if (c.includes("MAGICKEYBOARD") && c.includes("13")) return "MAGIC_KEYBOARD_13";
  if (c.includes("MAGICKEYBOARD") && c.includes("11")) return "MAGIC_KEYBOARD_11";
  if (c.includes("MAGICKEYBOARD")) return "MAGIC_KEYBOARD";
  if (c.includes("PENCILPRO")) return "APPLE_PENCIL_PRO";
  if (c.includes("PENCILUSBC")) return "APPLE_PENCIL_USBC";
  if (c.includes("PENCIL2") || c.includes("PENCIL2A")) return "APPLE_PENCIL_2";
  if (c.includes("PENCIL1") || c.includes("PENCIL1A") || c.includes("ADAPTADORUSBC")) return "APPLE_PENCIL_1";
  if (c.includes("AIRTAG2") && c.includes("4PACK")) return "AIRTAG_2_4PACK";
  if (c.includes("AIRTAG2")) return "AIRTAG_2_1PACK";
  if (c.includes("AIRTAG") && c.includes("4PACK")) return "AIRTAG_1_4PACK";
  if (c.includes("AIRTAG")) return "AIRTAG_1_1PACK";
  if (c.includes("APPLETV")) return "APPLE_TV_4K";

  // 2. AirPods
  if (c.includes("AIRPODSMAX2") || (c.includes("AIRPODSMAX") && c.includes("USBC"))) return "AIRPODS_MAX_2";
  if (c.includes("AIRPODSMAX")) return "AIRPODS_MAX_1";
  if (c.includes("AIRPODSPRO3")) return "AIRPODS_PRO_3";
  if (c.includes("AIRPODSPRO2") || (c.includes("AIRPODSPRO") && c.includes("USBC"))) return "AIRPODS_PRO_2";
  if (c.includes("AIRPODSPRO")) return "AIRPODS_PRO_1";
  if (c.includes("AIRPODS5") && (c.includes("SEMFIO") || c.includes("WIRELESS") || c.includes("RECARGASEMFIO"))) return "AIRPODS_5_WIRELESS";
  if (c.includes("AIRPODS5")) return "AIRPODS_5";
  if (c.includes("AIRPODS4") && c.includes("ANC")) return "AIRPODS_4_ANC";
  if (c.includes("AIRPODS4")) return "AIRPODS_4";
  if (c.includes("AIRPODS3")) return "AIRPODS_3";
  if (c.includes("AIRPODS2")) return "AIRPODS_2";

  // 3. Apple Watch
  if (c.includes("WATCH") || c.includes("ULTRA4") || c.includes("ULTRA3") || c.includes("ULTRA2")) {
    if (c.includes("ULTRA4")) return "WATCH_ULTRA_4";
    if (c.includes("ULTRA3")) return "WATCH_ULTRA_3";
    if (c.includes("ULTRA2")) return "WATCH_ULTRA_2";
    if (c.includes("SERIES12") || c.includes("WATCHS12")) return "WATCH_S12";
    if (c.includes("SERIES11") || c.includes("WATCHS11")) return "WATCH_S11";
    if (c.includes("SERIES10") || c.includes("WATCHS10")) return "WATCH_S10";
    if (c.includes("SERIES9") || c.includes("WATCHS9")) return "WATCH_S9";
    if (c.includes("SE3")) return "WATCH_SE_3";
    if (c.includes("SE2")) return "WATCH_SE_2";
  }

  // 4. iPad
  if (c.includes("IPAD")) {
    if (c.includes("IPADPRO") && c.includes("M5")) return "IPAD_PRO_M5";
    if (c.includes("IPADPRO") && c.includes("M4")) return "IPAD_PRO_M4";
    if (c.includes("IPADAIR") && c.includes("M4")) return "IPAD_AIR_M4";
    if (c.includes("IPADAIR") && c.includes("M3")) return "IPAD_AIR_M3";
    if (c.includes("IPADAIR") && c.includes("M2")) return "IPAD_AIR_M2";
    if (c.includes("IPADMINI7")) return "IPAD_MINI_7";
    if (c.includes("IPADMINI6")) return "IPAD_MINI_6";
    if (c.includes("IPAD11") || c.includes("A16")) return "IPAD_11";
    if (c.includes("IPAD10")) return "IPAD_10";
  }

  // 5. Mac (ProLED strictly separated from standard Liquid Retina XDR)
  if (c.includes("MACBOOKPRO") && c.includes("PROLED")) {
    if (c.includes("M5MAX")) return "MACBOOK_PRO_M5_MAX_PROLED";
    if (c.includes("M5PRO")) return "MACBOOK_PRO_M5_PRO_PROLED";
    return "MACBOOK_PRO_PROLED";
  }
  if (c.includes("MACBOOKPRO")) {
    if (c.includes("M5MAX")) return "MACBOOK_PRO_M5_MAX";
    if (c.includes("M5PRO")) return "MACBOOK_PRO_M5_PRO";
    if (c.includes("M5")) return "MACBOOK_PRO_M5";
    if (c.includes("M4MAX")) return "MACBOOK_PRO_M4_MAX";
    if (c.includes("M4PRO")) return "MACBOOK_PRO_M4_PRO";
    if (c.includes("M4")) return "MACBOOK_PRO_M4";
  }
  if (c.includes("MACBOOKAIR")) {
    if (c.includes("M5")) return "MACBOOK_AIR_M5";
    if (c.includes("M4")) return "MACBOOK_AIR_M4";
    if (c.includes("M3")) return "MACBOOK_AIR_M3";
  }
  if (c.includes("MACBOOKNEO")) return "MACBOOK_NEO";
  if (c.includes("MACMINI")) {
    if (c.includes("M6")) return "MAC_MINI_M6";
    if (c.includes("M4PRO")) return "MAC_MINI_M4_PRO";
    if (c.includes("M4")) return "MAC_MINI_M4";
  }
  if (c.includes("MACSTUDIO")) {
    if (c.includes("M5MAX")) return "MAC_STUDIO_M5_MAX";
    if (c.includes("M4MAX")) return "MAC_STUDIO_M4_MAX";
  }
  if (c.includes("IMAC")) {
    if (c.includes("M4")) return "IMAC_24_M4";
    return "IMAC";
  }

  // 6. iPhone (check Pro Max before Pro before Air/e/Plus/base)
  if (c.includes("IPHONEDUO")) return "IPHONE_DUO";
  if (c.includes("IPHONE18PROMAX")) return "IPHONE_18_PRO_MAX";
  if (c.includes("IPHONE18PRO")) return "IPHONE_18_PRO";
  if (c.includes("IPHONE18")) return "IPHONE_18";
  if (c.includes("IPHONE17PROMAX")) return "IPHONE_17_PRO_MAX";
  if (c.includes("IPHONE17PRO")) return "IPHONE_17_PRO";
  if (c.includes("IPHONE17AIR")) return "IPHONE_17_AIR";
  if (c.includes("IPHONE17E")) return "IPHONE_17E";
  if (c.includes("IPHONE17")) return "IPHONE_17";
  if (c.includes("IPHONE16PROMAX")) return "IPHONE_16_PRO_MAX";
  if (c.includes("IPHONE16PRO")) return "IPHONE_16_PRO";
  if (c.includes("IPHONE16PLUS")) return "IPHONE_16_PLUS";
  if (c.includes("IPHONE16E")) return "IPHONE_16E";
  if (c.includes("IPHONE16")) return "IPHONE_16";
  if (c.includes("IPHONE15PROMAX")) return "IPHONE_15_PRO_MAX";
  if (c.includes("IPHONE15PRO")) return "IPHONE_15_PRO";
  if (c.includes("IPHONE15PLUS")) return "IPHONE_15_PLUS";
  if (c.includes("IPHONE15")) return "IPHONE_15";
  if (c.includes("IPHONE14")) return "IPHONE_14";
  if (c.includes("IPHONE13")) return "IPHONE_13";

  return c;
}

interface ParsedOffer {
  raw: SupplierItem;
  modelKey: string;
  screenSize: string;
  watchMm: string;
  connectivity: "CELLULAR" | "WIFI_OR_GPS" | "";
  ram: string;
  storage: string;
  color: string;
  price: number;
}

function parseOffer(raw: SupplierItem): ParsedOffer {
  const { ram, storage } = parseOfferCapacity(raw.capacidade);
  return {
    raw,
    modelKey: resolveModelKey(raw.modelo),
    screenSize: extractScreenSize(raw.modelo),
    watchMm: extractWatchMm(raw.modelo),
    connectivity: extractConnectivity(raw.modelo),
    ram,
    storage,
    color: raw.cor || "",
    price: Number(raw.preco) || 0,
  };
}

function findLowestMatchingOffer(
  product: Product,
  variant: ProductVariant | undefined,
  offersByModel: Map<string, ParsedOffer[]>
): ParsedOffer | null {
  const prodModelKey = resolveModelKey(product.name);
  const pool = offersByModel.get(prodModelKey);
  if (!pool || pool.length === 0) return null;

  const vScreen = extractScreenSize(variant?.screenSize || variant?.size || product.name);
  const vWatchMm = extractWatchMm(variant?.size || product.name);
  const vConn = extractConnectivity(variant?.chip || product.name);
  const vRam = normalizeMemToken(variant?.ram);
  const vStorage = normalizeMemToken(variant?.storage);
  const vColor = variant?.color || "";

  const matches = pool.filter((offer) => {
    if (offer.price <= 0) return false;

    if (vScreen && offer.screenSize && offer.screenSize !== vScreen) return false;
    if (vWatchMm && offer.watchMm && offer.watchMm !== vWatchMm) return false;
    if (vConn && offer.connectivity && offer.connectivity !== vConn) return false;

    // For Macs with RAM/Storage
    if (vRam && offer.ram && offer.ram !== vRam) return false;
    if (vStorage && offer.storage && offer.storage !== vStorage) return false;
    // If variant specifies storage (iPhone/iPad/Mac) and offer has no storage, reject
    if (vStorage && !offer.storage && (product.category === "iphone" || product.category === "ipad" || product.category === "mac")) {
      return false;
    }
    if (vRam && !offer.ram && product.category === "mac") return false;

    if (vColor && !colorsCompatible(vColor, offer.color)) return false;

    return true;
  });

  if (matches.length === 0) return null;

  return matches.reduce((best, item) => (item.price < best.price ? item : best), matches[0]);
}

export function applySupplierFeedToCatalog(
  catalog: Product[],
  supplierItems: SupplierItem[]
): {
  updatedProducts: Map<string, { priceFrom: number; variants?: ProductVariant[] }>;
  matchedProductsCount: number;
  updatedVariantsCount: number;
  novoLacradoItems: number;
} {
  // Strictly accept ONLY "Novo / Lacrado" non-seminovo items with positive price
  const novoOffers = supplierItems.filter(
    (item) =>
      item &&
      item.condicao === "Novo / Lacrado" &&
      item.isSeminovo === false &&
      Number(item.preco) > 0
  );

  const offersByModel = new Map<string, ParsedOffer[]>();
  for (const raw of novoOffers) {
    const parsed = parseOffer(raw);
    const list = offersByModel.get(parsed.modelKey);
    if (list) list.push(parsed);
    else offersByModel.set(parsed.modelKey, [parsed]);
  }

  const updatedProducts = new Map<string, { priceFrom: number; variants?: ProductVariant[] }>();
  let matchedProductsCount = 0;
  let updatedVariantsCount = 0;

  for (const product of catalog) {
    if (!product.active || product.condition !== "new") continue;

    if (product.variants && product.variants.length > 0) {
      let productMatched = false;
      const nextVariants = product.variants.map((variant) => {
        const bestOffer = findLowestMatchingOffer(product, variant, offersByModel);
        if (!bestOffer) return variant;

        const { margin } = calculateProductMargin({
          name: product.name,
          category: product.category,
          size: variant.size,
          screenSize: variant.screenSize,
          condition: bestOffer.raw.condicao,
          isSeminovo: bestOffer.raw.isSeminovo,
          vitrineCategory: bestOffer.raw.vitrineCategory,
        });

        const finalPrice = Math.round(bestOffer.price + margin);
        productMatched = true;
        updatedVariantsCount++;
        return {
          ...variant,
          price: finalPrice,
          available: true,
        };
      });

      if (productMatched) {
        matchedProductsCount++;
        const pricedValues = nextVariants
          .filter((v) => v.available !== false && Number.isFinite(v.price) && v.price > 0)
          .map((v) => v.price);
        const nextPriceFrom = pricedValues.length > 0 ? Math.min(...pricedValues) : product.priceFrom;
        updatedProducts.set(product.id, {
          priceFrom: nextPriceFrom,
          variants: nextVariants,
        });
      }
    } else {
      const bestOffer = findLowestMatchingOffer(product, undefined, offersByModel);
      if (bestOffer) {
        const { margin } = calculateProductMargin({
          name: product.name,
          category: product.category,
          condition: bestOffer.raw.condicao,
          isSeminovo: bestOffer.raw.isSeminovo,
          vitrineCategory: bestOffer.raw.vitrineCategory,
        });
        matchedProductsCount++;
        updatedVariantsCount++;
        updatedProducts.set(product.id, {
          priceFrom: Math.round(bestOffer.price + margin),
        });
      }
    }
  }

  return {
    updatedProducts,
    matchedProductsCount,
    updatedVariantsCount,
    novoLacradoItems: novoOffers.length,
  };
}

export function getLastSupplierSync(): SupplierSyncResult | undefined {
  return global.__lastSupplierSync || (readSyncStatus() as SupplierSyncResult | null) || undefined;
}

export async function syncSupplierPrices(): Promise<SupplierSyncResult> {
  if (global.__syncInProgress) {
    return {
      success: false,
      timestamp: new Date().toISOString(),
      totalSupplierItems: 0,
      matchedProductsCount: 0,
      updatedVariantsCount: 0,
      errors: ["Sincronização já está em andamento."],
    };
  }

  global.__syncInProgress = true;
  const now = new Date();
  const timestamp = now.toISOString();
  const { dateStr: brasiliaDate } = getBrasiliaNow(now);

  try {
    const supplierItems = await fetchSupplierItems();
    const currentOverrides = { ...getProductOverrides() };

    // Build effective current catalog (preserving previously saved prices for untouched variants)
    const effectiveCatalog: Product[] = baseProducts.map((p) => {
      const ov = currentOverrides[p.id];
      if (!ov) return p;
      return {
        ...p,
        active: ov.active !== undefined ? ov.active : p.active,
        priceFrom: ov.priceFrom !== undefined ? ov.priceFrom : p.priceFrom,
        variants: ov.variants && ov.variants.length > 0 ? ov.variants : p.variants,
      };
    });

    const { updatedProducts, matchedProductsCount, updatedVariantsCount, novoLacradoItems } =
      applySupplierFeedToCatalog(effectiveCatalog, supplierItems);

    updatedProducts.forEach((data, prodId) => {
      currentOverrides[prodId] = {
        ...currentOverrides[prodId],
        priceFrom: data.priceFrom,
        ...(data.variants ? { variants: data.variants } : {}),
        supplierUpdatedAt: timestamp,
      };
    });

    if (matchedProductsCount > 0) {
      saveOverrides(currentOverrides);
    }

    const result: SupplierSyncResult = {
      success: true,
      timestamp,
      brasiliaDate,
      totalSupplierItems: supplierItems.length,
      novoLacradoItems,
      matchedProductsCount,
      updatedVariantsCount,
      lastSuccessfulAt: timestamp,
    };

    global.__lastSupplierSync = result;
    writeSyncStatus(result);
    return result;
  } catch (err: any) {
    const result: SupplierSyncResult = {
      success: false,
      timestamp,
      brasiliaDate,
      totalSupplierItems: 0,
      matchedProductsCount: 0,
      updatedVariantsCount: 0,
      errors: [err?.message || "Erro ao sincronizar preços com O Fornecedor."],
      lastSuccessfulAt: getLastSupplierSync()?.lastSuccessfulAt,
    };
    global.__lastSupplierSync = result;
    return result;
  } finally {
    global.__syncInProgress = false;
  }
}
