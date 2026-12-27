// Edge-compatible: no Node APIs or secrets. Never use a client-supplied nonce.
export function createNonce() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}

export function publicContentSecurityPolicy(nonce: string, development = false) {
  if (!/^[A-Za-z0-9+/]{22}==$/.test(nonce)) throw new Error("Invalid CSP nonce");
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `connect-src 'self'${development ? " ws: wss:" : ""}`,
    "img-src 'self' data: https://archive.org https://*.archive.org",
    "font-src 'self'",
    "media-src 'self' https://archive.org https://*.archive.org",
    "frame-src 'none'",
    "worker-src 'none'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
}

export function publicRequestHeaders(headers: Headers, nonce: string, policy: string) {
  const forwarded = new Headers(headers);
  forwarded.set("x-nonce", nonce);
  // Next.js reads the request policy to nonce its framework and bootstrap scripts.
  forwarded.set("Content-Security-Policy", policy);
  return forwarded;
}
