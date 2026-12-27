// Browser-only external store: just a fixed list of public asset symbols.
let memory = "[]";
export function watchlistSnapshot(){try{return localStorage.getItem("veymont-watchlist-v1")||memory;}catch{return memory;}}
export function subscribeWatchlist(update:()=>void){window.addEventListener("storage",update);window.addEventListener("veymont-watchlist",update);return()=>{window.removeEventListener("storage",update);window.removeEventListener("veymont-watchlist",update);};}
export function saveWatchlist(symbols:string[]){memory=JSON.stringify(symbols);try{localStorage.setItem("veymont-watchlist-v1",memory);}catch{/* Memory remains available when storage is disabled. */}window.dispatchEvent(new Event("veymont-watchlist"));}
