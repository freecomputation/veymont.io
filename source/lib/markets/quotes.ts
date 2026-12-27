export const ASSETS = [{ symbol: "BTC", name: "Bitcoin", mark: "₿" }, { symbol: "ETH", name: "Ethereum", mark: "Ξ" }, { symbol: "SOL", name: "Solana", mark: "◎" }] as const;
export type Quote = { symbol: string; price: number; change: number; high: number; low: number; fetchedAt: string };
export type MarketSnapshot = { quotes: Quote[]; unavailable: string[]; source: "Coinbase Exchange" };
export function parseQuote(symbol: string, value: unknown, now: Date): Quote {
  if (!ASSETS.some((a) => a.symbol === symbol) || !value || typeof value !== "object") throw new Error("invalid_quote");
  const row = value as Record<string, unknown>;
  const numbers = ["open", "last", "high", "low"].map((key) => {
    const value = row[key];
    if (typeof value !== "string" || !/^\d+(\.\d+)?$/.test(value) || value.length > 40) throw new Error("invalid_quote");
    const number = Number(value); if (!Number.isFinite(number) || number <= 0) throw new Error("invalid_quote"); return number;
  });
  const [open, price, high, low] = numbers;
  const change = (price - open) / open * 100;
  if (low > high || !Number.isFinite(change)) throw new Error("invalid_quote");
  return { symbol, price, high, low, change, fetchedAt: now.toISOString() };
}
export async function fetchQuote(symbol: string, fetcher: typeof fetch = fetch): Promise<Quote> {
  if (!ASSETS.some((a) => a.symbol === symbol)) throw new Error("unknown_asset");
  const response = await fetcher(`https://api.exchange.coinbase.com/products/${symbol}-USD/stats`, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } });
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json") || Number(response.headers.get("content-length") || 0) > 16384 || Number(response.headers.get("age") || 0) > 120) { await response.body?.cancel(); throw new Error("quote_unavailable"); }
  const reader = response.body?.getReader(); if (!reader) throw new Error("quote_unavailable");
  const chunks: Uint8Array[] = []; let size = 0;
  try { for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 16384) throw new Error("quote_too_large"); chunks.push(value); } }
  finally { await reader.cancel(); reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return parseQuote(symbol, JSON.parse(new TextDecoder().decode(bytes)), new Date());
}
export async function marketSnapshot(fetcher: typeof fetch = fetch): Promise<MarketSnapshot> {
  const results = await Promise.allSettled(ASSETS.map((a) => fetchQuote(a.symbol, fetcher)));
  return { source: "Coinbase Exchange", quotes: results.flatMap((r) => r.status === "fulfilled" ? [r.value] : []), unavailable: results.flatMap((r,i) => r.status === "rejected" ? [ASSETS[i].symbol] : []) };
}
