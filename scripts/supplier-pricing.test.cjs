const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

function load(file, imports = {}) {
  const defaultImports = {
    "./supplier-feed": {
      fetchSupplierItems: async () => [],
    },
    "./supplier-status": {
      readSyncStatus: () => null,
      writeSyncStatus() {},
    },
  };
  const resolved = { ...defaultImports, ...imports };
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(
    code,
    {
      module: mod,
      exports: mod.exports,
      require: (name) => {
        if (name in resolved) return resolved[name];
        return require(name);
      },
      console,
      global: {},
      process,
      fetch: async () => ({ ok: true, json: async () => ({ ok: true, offers: [] }) }),
      setTimeout,
      clearTimeout,
      AbortController,
      Intl,
    },
    { filename: file }
  );
  return mod.exports;
}

const margins = load("src/lib/pricing/margins.ts");

test("margin priority follows CPO > Modelo > Seminovo > Nome > Categoria > Padrão", () => {
  // 1. CPO beats everything (even iPhone Duo and MacBook Pro M5 Max ProLED)
  assert.equal(margins.calculateProductMargin({ name: "iPhone Duo", condition: "CPO" }).margin, 750);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Max ProLED 16"', vitrineCategory: "CPO" }).margin, 750);

  // 2. Exceções por Modelo (beat Seminovo & Nome)
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Max ProLED', screenSize: '14"' }).margin, 4500);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Max ProLED', screenSize: '16"' }).margin, 4500);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Pro ProLED', screenSize: '14"' }).margin, 4000);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Pro ProLED', screenSize: '16"' }).margin, 4000);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Max', screenSize: '14"' }).margin, 2500);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M5 Max', screenSize: '16"' }).margin, 2500);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M4 Max', screenSize: '16"' }).margin, 2500);
  assert.equal(margins.calculateProductMargin({ name: "iPhone Duo", category: "iphone" }).margin, 2300);
  assert.equal(margins.calculateProductMargin({ name: "iPhone 18 Pro Max", category: "iphone" }).margin, 1600);

  // 3. Seminovo beats Nome & Categoria
  assert.equal(margins.calculateProductMargin({ name: "iPhone 17 Pro Max", isSeminovo: true }).margin, 600);
  assert.equal(margins.calculateProductMargin({ name: "MacBook Air M5", condition: "Seminovo" }).margin, 600);

  // 4. Regras por Nome
  assert.equal(margins.calculateProductMargin({ name: "AirPods Max 2", category: "airpods" }).margin, 850);
  assert.equal(margins.calculateProductMargin({ name: "Mac Studio M5 Max", category: "mac" }).margin, 2500);
  assert.equal(margins.calculateProductMargin({ name: 'MacBook Pro M4 Max', screenSize: '14"' }).margin, 2500);
  assert.equal(margins.calculateProductMargin({ name: "iPhone 18 Pro", category: "iphone" }).margin, 1300);
  assert.equal(margins.calculateProductMargin({ name: "MacBook Air M5", category: "mac" }).margin, 1000);
  assert.equal(margins.calculateProductMargin({ name: "MacBook Pro M5", category: "mac" }).margin, 1300);
  assert.equal(margins.calculateProductMargin({ name: 'Smart Folio para iPad Air 13"', category: "accessories" }).margin, 400);
  assert.equal(margins.calculateProductMargin({ name: "Apple Pencil Pro", category: "accessories" }).margin, 200);
  assert.equal(margins.calculateProductMargin({ name: "AirTag 2 — 4 Pack", category: "accessories" }).margin, 350);
  assert.equal(margins.calculateProductMargin({ name: "AirTag 1ª Geração — 1 Pack", category: "accessories" }).margin, 100);
  assert.equal(margins.calculateProductMargin({ name: 'Magic Keyboard para iPad Pro / Air 11"', category: "accessories" }).margin, 400);
  assert.equal(margins.calculateProductMargin({ name: "Smart Keyboard", category: "accessories" }).margin, 400);
  assert.equal(margins.calculateProductMargin({ name: "Magic Mouse 3", category: "accessories" }).margin, 430);
  assert.equal(margins.calculateProductMargin({ name: "Apple TV 4K 128GB", category: "accessories" }).margin, 500);
  assert.equal(margins.calculateProductMargin({ name: "iPad Pro M5", category: "ipad" }).margin, 750);
  assert.equal(margins.calculateProductMargin({ name: "iPad Air M4", category: "ipad" }).margin, 750);
  assert.equal(margins.calculateProductMargin({ name: "Apple Watch Ultra 4", category: "watch" }).margin, 800);
  assert.equal(margins.calculateProductMargin({ name: "Apple Watch Series 12", category: "watch" }).margin, 800);

  // 5. Por Categoria
  assert.equal(margins.calculateProductMargin({ name: 'iMac 24" M4', category: "mac" }).margin, 2300);
  assert.equal(margins.calculateProductMargin({ name: "Mac mini M6", category: "mac" }).margin, 1300);
  assert.equal(margins.calculateProductMargin({ name: "iPhone 17", category: "iphone" }).margin, 750);
  assert.equal(margins.calculateProductMargin({ name: "iPad 11 (A16)", category: "ipad" }).margin, 500);
  assert.equal(margins.calculateProductMargin({ name: "Apple Watch SE 3", category: "watch" }).margin, 500);
  assert.equal(margins.calculateProductMargin({ name: "AirPods 5", category: "airpods" }).margin, 500);
});

test("supplier sync applies exact margins only to Novo / Lacrado offers and preserves unmatched variants", async () => {
  const sampleCatalog = [
    {
      id: "iphone-18-pro-max",
      name: "iPhone 18 Pro Max",
      slug: "iphone-18-pro-max",
      category: "iphone",
      condition: "new",
      active: true,
      priceFrom: 9999,
      variants: [
        { storage: "256GB", color: "Silver", price: 9999, available: true },
        { storage: "1TB", color: "Glacier", price: 14500, available: true },
      ],
    },
    {
      id: "iphone-17",
      name: "iPhone 17",
      slug: "iphone-17",
      category: "iphone",
      condition: "new",
      active: true,
      priceFrom: 6200,
      variants: [{ storage: "256GB", color: "Black", price: 6200, available: true }],
    },
  ];

  const feedOffers = [
    // Seminovo must be IGNORED for new products
    { id: "1", modelo: "IPHONE 17", capacidade: "256GB", cor: "PRETO", categoria: "iPhones", vitrineCategory: "SEMI", condicao: "Seminovo", isSeminovo: true, preco: 3000, atualizadoEm: "14/12/2026" },
    // Valid Novo / Lacrado
    { id: "2", modelo: "IPHONE 17", capacidade: "256GB", cor: "PRETO", categoria: "iPhones", vitrineCategory: "IPH", condicao: "Novo / Lacrado", isSeminovo: false, preco: 5300, atualizadoEm: "14/12/2026" },
    { id: "3", modelo: "IPHONE 18 PRO MAX", capacidade: "256GB", cor: "PRATA", categoria: "iPhones", vitrineCategory: "IPH", condicao: "Novo / Lacrado", isSeminovo: false, preco: 8500, atualizadoEm: "14/12/2026" },
    { id: "4", modelo: "IPHONE 18 PRO MAX", capacidade: "256GB", cor: "PRATA", categoria: "iPhones", vitrineCategory: "IPH", condicao: "Novo / Lacrado", isSeminovo: false, preco: 8900, atualizadoEm: "14/12/2026" },
  ];

  let saved = null;
  const syncMod = load("src/lib/supplier-sync.ts", {
    "@/data/products": { products: sampleCatalog },
    "./supplier-feed": { fetchSupplierItems: async () => feedOffers },
    "./products-store": { getProductOverrides: () => ({}), saveOverrides: (ov) => { saved = ov; } },
    "./pricing/margins": margins,
  });

  const res = await syncMod.syncSupplierPrices();
  assert.equal(res.success, true);
  assert.equal(res.matchedProductsCount, 2);
  assert.equal(res.updatedVariantsCount, 2);
  // iPhone 17: 5300 + 750 = 6050
  assert.equal(saved["iphone-17"].priceFrom, 6050);
  assert.equal(saved["iphone-17"].variants[0].price, 6050);
  // iPhone 18 Pro Max: min(8500, 8900) + 1600 = 10100; unmatched 1TB Glacier kept at 14500
  assert.equal(saved["iphone-18-pro-max"].priceFrom, 10100);
  assert.equal(saved["iphone-18-pro-max"].variants[0].price, 10100);
  assert.equal(saved["iphone-18-pro-max"].variants[1].price, 14500);
});

test("saved prices remain visible after restart even with old timestamps", () => {
  const product = { id: "phone", name: "iPhone 17", slug: "iphone-17", category: "iphone", condition: "new", priceFrom: 4750, variants: [{ storage: "256GB", color: "BLACK", price: 4750, available: true }] };
  const old = { phone: { priceFrom: 4100, supplierUpdatedAt: "2026-12-14T15:00:00Z", variants: [{ storage: "256GB", color: "BLACK", price: 4100, available: true }] } };
  const imports = { fs: { default: { existsSync: () => true, readFileSync: () => JSON.stringify(old) } }, path: { default: require("node:path") }, "@/data/products": { products: [product] }, "./site-settings": { getSiteSettings: () => ({ hideAllPrices: false }) } };
  for (let restart = 0; restart < 2; restart++) {
    const { getAllProductsWithOverrides } = load("src/lib/products-store.ts", imports);
    const p = getAllProductsWithOverrides()[0];
    assert.equal(p.priceFrom, 4100);
    assert.equal(p.variants[0].price, 4100);
  }
});
