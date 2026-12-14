/**
 * Regras oficiais de margem fixa (em R$) — Mundo Apple Delivery.
 * Ordem de prioridade (vale a regra mais específica):
 * CPO > Modelo > Seminovo > Nome > Categoria > Padrão
 */

export interface MarginInput {
  name: string;
  category?: string;
  size?: string;
  screenSize?: string;
  condition?: string;
  isSeminovo?: boolean;
  vitrineCategory?: string;
}

export interface MarginMatch {
  margin: number;
  rule: string;
}

function normText(value?: string): string {
  if (!value) return "";
  return value
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/["""″']/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function calculateProductMargin(input: MarginInput): MarginMatch {
  const fullName = normText(
    [input.name, input.screenSize, input.size].filter(Boolean).join(" ")
  );
  const compact = fullName.replace(/[^A-Z0-9]/g, "");
  const condNorm = normText(input.condition);
  const vitrineNorm = normText(input.vitrineCategory);
  const catNorm = normText(input.category);

  // 1. CPO (vale acima de todas as outras)
  if (
    condNorm === "CPO" ||
    vitrineNorm === "CPO" ||
    /\bCPO\b/.test(fullName)
  ) {
    return { margin: 750, rule: "CPO" };
  }

  // 2. EXCEÇÕES POR MODELO
  const hasProLed = compact.includes("PROLED");
  const is14 = fullName.includes('14"') || /\b14\b/.test(fullName);
  const is16 = fullName.includes('16"') || /\b16\b/.test(fullName);

  if (compact.includes("MACBOOKPRO") && compact.includes("M5MAX") && hasProLed && (is14 || is16)) {
    return { margin: 4500, rule: is16 ? 'Modelo: MacBook Pro M5 Max ProLED 16"' : 'Modelo: MacBook Pro M5 Max ProLED 14"' };
  }
  if (compact.includes("MACBOOKPRO") && compact.includes("M5PRO") && hasProLed && (is14 || is16)) {
    return { margin: 4000, rule: is16 ? 'Modelo: MacBook Pro M5 Pro ProLED 16"' : 'Modelo: MacBook Pro M5 Pro ProLED 14"' };
  }
  if (compact.includes("MACBOOKPRO") && compact.includes("M5MAX") && (is14 || is16)) {
    return { margin: 2500, rule: is16 ? 'Modelo: MacBook Pro M5 Max 16"' : 'Modelo: MacBook Pro M5 Max 14"' };
  }
  if (compact.includes("MACBOOKPRO") && compact.includes("M4MAX") && is16) {
    return { margin: 2500, rule: 'Modelo: MacBook Pro M4 Max 16"' };
  }
  if (compact.includes("IPHONEDUO")) {
    return { margin: 2300, rule: "Modelo: iPhone Duo" };
  }
  if (compact.includes("IPHONE18PROMAX")) {
    return { margin: 1600, rule: "Modelo: iPhone 18 Pro Max" };
  }

  // 3. SEMINOVO (qualquer modelo)
  if (
    input.isSeminovo === true ||
    condNorm === "USED" ||
    condNorm === "SEMINOVO" ||
    vitrineNorm === "SEMI"
  ) {
    return { margin: 600, rule: "Seminovo" };
  }

  // 4. REGRAS POR NOME
  if (compact.includes("AIRPODSMAX")) {
    return { margin: 850, rule: "Nome: AirPods Max" };
  }
  if (compact.includes("MACSTUDIO")) {
    return { margin: 2500, rule: "Nome: Mac Studio" };
  }
  if (compact.includes("MACBOOK") && compact.includes("MAX")) {
    return { margin: 2500, rule: "Nome: MacBook Max" };
  }
  if (compact.includes("IPHONEDUO")) {
    return { margin: 2300, rule: "Nome: iPhone Duo" };
  }
  if (compact.includes("IPHONE18")) {
    return { margin: 1300, rule: "Nome: iPhone 18" };
  }
  if (compact.includes("MACBOOKAIR")) {
    return { margin: 1000, rule: "Nome: MacBook Air" };
  }
  if (compact.includes("MACBOOKPRO")) {
    return { margin: 1300, rule: "Nome: MacBook Pro" };
  }
  if (compact.includes("FOLIO")) {
    return { margin: 400, rule: "Nome: Folio" };
  }
  if (compact.includes("PENCIL")) {
    return { margin: 200, rule: "Nome: Pencil" };
  }
  if (compact.includes("AIRTAG") && (compact.includes("4PACK") || fullName.includes("4 PACK"))) {
    return { margin: 350, rule: "Nome: AirTag 4 pack" };
  }
  if (compact.includes("AIRTAG")) {
    return { margin: 100, rule: "Nome: AirTag" };
  }
  if (compact.includes("MAGICKEYBOARD")) {
    return { margin: 400, rule: "Nome: Magic Keyboard" };
  }
  if (compact.includes("SMARTKEYBOARD")) {
    return { margin: 400, rule: "Nome: Smart Keyboard" };
  }
  if (compact.includes("MAGICMOUSE")) {
    return { margin: 430, rule: "Nome: Magic Mouse" };
  }
  if (compact.includes("APPLETV")) {
    return { margin: 500, rule: "Nome: Apple TV" };
  }
  if (compact.includes("IPADPRO")) {
    return { margin: 750, rule: "Nome: iPad Pro" };
  }
  if (compact.includes("IPADAIR")) {
    return { margin: 750, rule: "Nome: iPad Air" };
  }
  if (compact.includes("WATCH") && compact.includes("ULTRA")) {
    return { margin: 800, rule: "Nome: Watch Ultra" };
  }
  if (
    compact.includes("WATCH") &&
    (compact.includes("SERIES12") || compact.includes("WATCHS12") || /\bS12\b/.test(fullName))
  ) {
    return { margin: 800, rule: "Nome: Watch S12" };
  }

  // 5. POR CATEGORIA
  if (compact.includes("IMAC") || vitrineNorm === "IMAC" || catNorm === "IMAC") {
    return { margin: 2300, rule: "Categoria: iMac" };
  }
  if (
    catNorm === "MAC" ||
    catNorm === "MACBOOK & IMAC" ||
    vitrineNorm === "MCB" ||
    compact.includes("MACMINI") ||
    compact.includes("MACBOOK")
  ) {
    return { margin: 1300, rule: "Categoria: Mac" };
  }
  if (catNorm === "IPHONE" || catNorm === "IPHONES" || vitrineNorm === "IPH") {
    return { margin: 750, rule: "Categoria: iPhone Lacrado" };
  }
  if (catNorm === "IPAD" || vitrineNorm === "IPAD") {
    return { margin: 500, rule: "Categoria: iPad" };
  }
  if (catNorm === "WATCH" || catNorm === "APPLE WATCH" || vitrineNorm === "RLG") {
    return { margin: 500, rule: "Categoria: Apple Watch" };
  }
  if (catNorm === "AIRPODS" || vitrineNorm === "PODS") {
    return { margin: 500, rule: "Categoria: AirPods" };
  }

  // 6. PADRÃO (ex: Magic Trackpad ou outros acessórios)
  return { margin: 400, rule: "Padrão" };
}
