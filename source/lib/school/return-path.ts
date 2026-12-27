export function studyReturnPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/")) return "/awards";
  try {
    const url = new URL(value, "https://veymont.local");
    if (url.origin !== "https://veymont.local" || !/^\/(?:$|study(?:\/|$)|desk(?:\/|$)|research(?:\/|$)|library(?:\/|$)|journal(?:\/|$)|awards(?:\/|$)|papers(?:\/|$)|scripture(?:\/|$)|administration(?:\/|$)|my-account(?:\/|$)|review(?:\/|$)|lounge(?:\/|$))/.test(url.pathname)) return "/awards";
    return url.pathname + url.search + url.hash;
  } catch { return "/awards"; }
}
