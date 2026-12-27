import { marketSnapshot, type MarketSnapshot } from "@/lib/markets/quotes";
export const dynamic = "force-dynamic";
// Only resolved PUBLIC quotes are retained. No request, identity, connection or
// pending I/O crosses requests. Per-isolate cache is a best effort, not durable.
let cached: { until: number; value: MarketSnapshot } | undefined;
export async function GET() {
  const value = cached && cached.until > Date.now() ? cached.value : await marketSnapshot();
  if (!cached || cached.until <= Date.now()) cached = { value, until: Date.now() + (value.quotes.length ? 60000 : 15000) };
  return Response.json(value, { headers: { "Cache-Control": "no-store" } });
}
