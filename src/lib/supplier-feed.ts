export interface SupplierItem {
  id: string;
  modelo: string;
  capacidade: string;
  cor: string;
  categoria: string;
  vitrineCategory: string;
  condicao: string;
  isSeminovo: boolean;
  preco: number;
  atualizadoEm: string;
}

export interface SupplierFeedResponse {
  ok: boolean;
  date?: string;
  generatedAt?: string;
  totalOffers?: number;
  offers: SupplierItem[];
}

const DEFAULT_FEED_URL = "https://ofornecedor.tech/api/lojas/v1/feed";
const DEFAULT_API_KEY = "ofl_4ea07ae22cd25b7699041fd5d0af439be03f53d9";

export async function fetchSupplierFeed(): Promise<SupplierFeedResponse> {
  const url = process.env.OFORNECEDOR_API_URL || DEFAULT_FEED_URL;
  const apiKey = process.env.OFORNECEDOR_API_KEY || DEFAULT_API_KEY;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "X-API-Key": apiKey,
      Accept: "application/json",
      "Cache-Control": "no-cache",
      "User-Agent": "MundoAppleDelivery/3.0",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(`API O Fornecedor retornou HTTP ${response.status}`);
  }

  const json = await response.json();
  if (!json || json.ok !== true || !Array.isArray(json.offers)) {
    throw new Error("Resposta da API O Fornecedor vazia ou em formato inválido.");
  }

  return {
    ok: true,
    date: json.date,
    generatedAt: json.generatedAt,
    totalOffers: typeof json.totalOffers === "number" ? json.totalOffers : json.offers.length,
    offers: json.offers,
  };
}

export async function fetchSupplierItems(): Promise<SupplierItem[]> {
  const feed = await fetchSupplierFeed();
  return feed.offers;
}
