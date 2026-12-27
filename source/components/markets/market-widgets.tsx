"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ASSETS, type MarketSnapshot } from "@/lib/markets/quotes";
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
import { watchlistSnapshot, subscribeWatchlist, saveWatchlist } from "@/lib/markets/watchlist";
export function MarketWidgets() {
  const [snapshot, setSnapshot] = useState<MarketSnapshot>(), [status, setStatus] = useState("Loading market snapshot…"), [now, setNow] = useState(0), [onlySaved, setOnlySaved] = useState(false);
  const savedWatchlist = useSyncExternalStore(subscribeWatchlist,watchlistSnapshot,()=>"[]");
  const favorites=useMemo(()=>{try{const saved:unknown=JSON.parse(savedWatchlist);return Array.isArray(saved)?saved.filter((s):s is string=>typeof s==="string"&&ASSETS.some((a)=>a.symbol===s)):[];}catch{return [];}},[savedWatchlist]);
  useEffect(() => {
    const controller = new AbortController(); let pending = false;
    async function load() {
      if (document.hidden || pending) return; pending = true;
      try { const response = await fetch("/api/markets", { cache: "no-store", signal: controller.signal }); if(!response.ok) throw new Error(); const data: MarketSnapshot = await response.json(); if (!controller.signal.aborted) { setNow(Date.now()); setSnapshot(data); setStatus(data.unavailable.length ? "Some market data is unavailable. Retrying automatically." : "USD · rolling 24 hours · refreshes every minute"); } }
      catch { if(!controller.signal.aborted) { setSnapshot(undefined); setStatus("Market data is unavailable. Retrying automatically."); } } finally { pending = false; }
    }
    const refresh=()=>{setNow(Date.now());void load();}; void load(); const interval = setInterval(refresh,60000); document.addEventListener("visibilitychange",refresh);
    return () => { controller.abort(); clearInterval(interval); document.removeEventListener("visibilitychange",refresh); };
  }, []);
  function toggle(symbol: string) { const next = favorites.includes(symbol) ? favorites.filter((s) => s !== symbol) : [...favorites,symbol]; saveWatchlist(next); }
  return <section className="market-section" aria-label="Digital asset market snapshot"><div className="section-heading"><div><p className="eyebrow">A little context for your day</p><h2>Markets at a glance.</h2></div><button className="quiet-button" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>{onlySaved ? "Show all assets" : "My watchlist"}</button></div><p className="small-copy" role="status">{status}</p>
    <div className="market-grid">{ASSETS.filter((a) => !onlySaved || favorites.includes(a.symbol)).map((asset) => { const quote = snapshot?.quotes.find((q) => q.symbol === asset.symbol); const fresh = quote && now - Date.parse(quote.fetchedAt) < 180000; return <article className="market-card" key={asset.symbol}><div className="market-top"><span className={`asset-mark asset-${asset.symbol.toLowerCase()}`}>{asset.mark}</span><div><strong>{asset.name}</strong><span className="muted">{asset.symbol} / USD</span></div><button className="save-asset" aria-label={`${favorites.includes(asset.symbol) ? "Remove" : "Save"} ${asset.name} ${favorites.includes(asset.symbol) ? "from" : "to"} watchlist`} aria-pressed={favorites.includes(asset.symbol)} onClick={() => toggle(asset.symbol)}>{favorites.includes(asset.symbol) ? "★" : "☆"}</button></div><p className="market-price">{fresh ? usd.format(quote.price) : "—"}</p><p className={fresh && quote.change >= 0 ? "positive" : "muted"}>{fresh ? `${quote.change >= 0 ? "+" : ""}${quote.change.toFixed(2)}% over 24h` : snapshot ? "Quote unavailable" : "Waiting for quote"}</p>{fresh && <><div className="market-range"><span>Low {usd.format(quote.low)}</span><span>High {usd.format(quote.high)}</span></div><p className="small-copy">Fetched {new Date(quote.fetchedAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</p></>}</article>; })}</div>
    {onlySaved && !favorites.length && <p className="empty-state">Save an asset with the star to create your watchlist on this device.</p>}
    <p className="small-copy">Source: <a href="https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-stats" target="_blank" rel="noopener noreferrer">Coinbase Exchange</a>. Exchange-specific snapshot; may be delayed. Watchlist preferences stay on this device.</p>
  </section>;
}
