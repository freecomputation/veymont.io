import assert from "node:assert/strict";
import test from "node:test";
import { verifyChallenge } from "../lib/admissions/http.ts";
import { AdmissionError } from "../lib/admissions/validation.ts";

const unavailable = (error: unknown) => error instanceof AdmissionError && error.status === 503 && error.code === "verification_unavailable";
test("challenge secrets go only to the fixed endpoint without following redirects", async () => {
  const fetcher = (async (url, options) => {
    assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
    assert.equal(options?.redirect, "error");
    assert.equal(options?.cache, "no-store");
    assert.ok(options?.signal);
    assert.equal(new URLSearchParams(options?.body as URLSearchParams).get("secret"), "synthetic-secret");
    return Response.json({ success: true, hostname: "staging.example.com", action: "apply" });
  }) as typeof fetch;
  await verifyChallenge("synthetic-token", "synthetic-secret", "staging.example.com", fetcher);
});

test("malformed, empty and oversized challenge responses fail closed", async () => {
  const responses = [Response.json(null), Response.json([]), new Response("{invalid"), new Response(null), new Response("{}", { headers: { "content-length": "999999" } }), new Response('"' + "x".repeat(16384) + '"', { headers: { "content-length": "2" } }), new Response(new Uint8Array([255, 254]))];
  for (const response of responses) await assert.rejects(verifyChallenge("fixture", "fixture", "staging.example.com", (async () => response) as typeof fetch), unavailable);
});

test("challenge stream failures never expose upstream diagnostics", async () => {
  const body = new ReadableStream({ start(controller) { controller.error(new Error("private-upstream-details")); } });
  await assert.rejects(verifyChallenge("fixture", "fixture", "staging.example.com", (async () => new Response(body)) as typeof fetch), (error: unknown) => unavailable(error) && !(error as Error).message.includes("private-upstream-details"));
});
