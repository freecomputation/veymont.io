import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
const worker = process.argv.includes("--worker");
const port = worker ? 3138 : 3137;
const base = `http://127.0.0.1:${port}`;
const args = worker
  ? ["node_modules/wrangler/bin/wrangler.js", "dev", ...(process.argv.includes("--staging") ? ["--env", "staging"] : []), "--local", "--ip", "127.0.0.1", "--port", String(port), "--var", "AUTH_ENABLED:false", "--var", "ADMISSIONS_ENABLED:false", "--var", "BILLING_ENABLED:false", "--var", "CONTENT_ENABLED:false", "--var", "EMAIL_ENABLED:false", "--var", "CHAT_ENABLED:false", "--var", "VEYMONT_ENV:smoke"]
  : ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)];
const server = spawn(process.execPath, args, { stdio: "inherit", env: { ...process.env, AUTH_ENABLED: "false", ADMISSIONS_ENABLED: "false", BILLING_ENABLED: "false", CONTENT_ENABLED: "false", EMAIL_ENABLED: "false", CHAT_ENABLED: "false", VEYMONT_ENV: "smoke", WRANGLER_SEND_METRICS: "false" } });
let startupError;
server.on("error", (error) => { startupError = error; });
const request = (path, options = {}) => fetch(base + path, { ...options, signal: AbortSignal.timeout(15000) });
const nonces = new Set();
function checkDocumentSecurity(response, html, path) {
  const policy = response.headers.get("content-security-policy") || "";
  const scriptPolicy = policy.split(";").find((value) => value.trim().startsWith("script-src ")) || "";
  const nonce = /'nonce-([A-Za-z0-9+/]+={0,2})'/.exec(scriptPolicy)?.[1];
  assert.ok(nonce, `${path}: missing nonce`);
  assert.notEqual(nonce, "forged-client-nonce", path);
  assert.ok(!nonces.has(nonce), `${path}: reused nonce`);
  nonces.add(nonce);
  assert.match(scriptPolicy, /'strict-dynamic'/);
  assert.doesNotMatch(scriptPolicy, /unsafe-inline|unsafe-eval/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /object-src 'none'/);
  const scripts = [...html.matchAll(/<script\b[^>]*>/gi)];
  assert.ok(scripts.length > 0, `${path}: no framework scripts found`);
  for (const [script] of scripts) assert.ok(script.includes(`nonce="${nonce}"`), `${path}: script missing response nonce`);
  assert.match(response.headers.get("cache-control") || "", /no-store/);
  assert.equal(response.headers.get("cdn-cache-control"), "no-store");
  assert.equal(response.headers.get("cloudflare-cdn-cache-control"), "no-store");
}
try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    if (startupError) throw startupError;
    if (server.exitCode !== null) throw new Error("Smoke-test server exited before becoming ready");
    try { ready = (await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(1000) })).ok; } catch { /* The server may still be starting. */ }
    if (ready) break;
    await delay(1000);
  }
  assert.ok(ready, "Smoke-test server did not become ready");
  for (const path of ["/", "/", "/about", "/support", "/membership", "/apply", "/login", "/register", "/billing", "/profile", "/chat-settings", "/workspace-settings"]) {
    const response = await request(path, { headers: { "x-nonce": "forged-client-nonce", "Content-Security-Policy": "script-src *" } });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    const html = await response.text();
    assert.match(html, /Veymont|VEYMONT/, path);
    checkDocumentSecurity(response, html, path);
  }
  for (const path of ["/workspace", "/saved", "/preview/members", "/chat", "/mentors", "/dashboard", "/intelligence", "/opportunities", "/network", "/library", "/account", "/admin", "/editor", "/intelligence/draft", "/opportunities/draft"]) {
    const response = await request(path, { headers: { "x-role": "admin", "cookie": "role=admin; membership=active; mfaVerified=true" } });
    const html = await response.text();
    // Streaming not-found responses can carry HTTP 200; content must still be denied.
    assert.ok([200, 404].includes(response.status), path);
    assert.match(html, /Page unavailable/, path);
    assert.doesNotMatch(html, /No live member data is present|Application review, publishing|Verify and continue|Account security/, path);
    checkDocumentSecurity(response, html, path);
  }
  const missing = await request("/unavailable-page.json");
  const missingHtml = await missing.text();
  assert.match(missingHtml, /Page unavailable/);
  checkDocumentSecurity(missing, missingHtml, "dotted 404");
  for (const path of ["/api/workspace/projects", "/api/workspace/saved", "/api/chat/messages", "/api/chat/threads", "/api/chat/settings", "/api/mentors/requests", "/api/admin/chat", "/api/admin/email", "/api/content/profile", "/api/content/reports", "/api/editor/revisions", "/api/applications", "/api/billing/portal", "/api/billing/reconcile", "/api/webhooks/stripe", "/api/admin/verify", "/api/invitations/accept"]) {
    const response = await request(path, { method: "POST", body: "{}", headers: { "Content-Type": "application/json", "Origin": base, "x-role": "admin" } });
    assert.equal(response.status, 503, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  const retiredCheckout = await request("/api/billing/checkout", { method: "POST", body: JSON.stringify({ plan: "monthly", termsAccepted: true }), headers: { "Content-Type": "application/json", "Origin": base } });
  assert.equal(retiredCheckout.status, 410);
  assert.equal(retiredCheckout.headers.get("cache-control"), "no-store");
  assert.equal((await retiredCheckout.json()).code, "school_is_free");
  for (const path of ["/api/workspace/projects", "/api/workspace/saved", "/api/workspace/privacy", "/api/chat/messages", "/api/chat/threads", "/api/chat/settings", "/api/mentors", "/api/mentors/requests", "/api/admin/chat", "/api/admin/email", "/api/content/publications", "/api/content/directory", "/api/content/download?kind=briefing&slug=draft", "/api/content/profile", "/api/editor/revisions", "/api/editor/reports", "/api/admin/applications", "/api/admission"]) {
    const response = await request(path, { headers: { "x-role": "admin", "cookie": "role=admin; mfaVerified=true" } });
    assert.equal(response.status, 503, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  for (const path of ["/brand/veymont-emblem.png", "/brand/crest.webp", "/brand/banner.webp"]) assert.equal((await request(path)).status, 200, path);
  for (const path of ["/api/workspace/projects", "/api/workspace/saved", "/api/workspace/privacy"]) {
    const response = await request(path, { method: "DELETE", body: JSON.stringify({ confirmed: true }), headers: { "Content-Type": "application/json", "Origin": base } });
    assert.equal(response.status, 503, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  console.log(`${worker ? "Local Worker" : "Next.js"} smoke checks passed: nonced scripts, nonce isolation, no private caching, public pages, member/admin/verification denial, disabled APIs, assets.`);
} finally {
  server.kill("SIGTERM");
}
