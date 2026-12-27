import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { emailAddress, emailConfiguration } from "../lib/email/config.ts";
import { emailPayload, encryptPayload, decryptPayload } from "../lib/email/payload.ts";
import { ResendProvider, EmailProviderError } from "../lib/email/provider.ts";
import { emailEnvironment, emailFixtureConfiguration as configuration } from "./fixtures/email.ts";

test("email activation requires staging isolation, separate role and exact recipients", () => {
  assert.ok(configuration);
  for (const change of [{ EMAIL_ENABLED: "false" }, { EMAIL_MODE: "live" }, { EMAIL_PAYLOAD_KEY: "short" }, { EMAIL_TEST_RECIPIENTS: "*" }, { EMAIL_FROM: "a@example.com\r\nBcc: other@example.com" }, { EMAIL_DATABASE_URL: emailEnvironment.DATABASE_URL }, { EMAIL_DATABASE_URL: "postgresql://email:fixture@other.example/veymont_test" }, { EMAIL_TEST_RECIPIENTS: "" }]) assert.equal(emailConfiguration({ ...emailEnvironment, ...change }), null);
  assert.equal(emailAddress("UPPER@example.com"), "upper@example.com");
  assert.equal(emailAddress("person@example.com\n"), null);
});
test("bounded transactional templates do not imply admission or payment success", () => {
  const received = emailPayload("application-received", "delivered@resend.dev", configuration);
  assert.match(received.text, /not an admission or payment confirmation/);
  const token = "x".repeat(43), invitation = emailPayload("invitation-issued", "delivered@resend.dev", configuration, token, new Date("2026-09-15T00:00:00Z"));
  assert.match(invitation.text, /single-use/); assert.ok(invitation.text.includes(token)); assert.ok(!new URL("/onboarding", configuration.origin).search);
  assert.match(emailPayload("invitation-accepted", "delivered@resend.dev", configuration).text, /not active until payment/);
  assert.throws(() => emailPayload("invitation-issued", "delivered@resend.dev", configuration, "bad", new Date()));
  assert.throws(() => emailPayload("application-received", "unapproved@example.com", configuration));
});
test("encrypted email bodies use random nonces and authenticate row binding and bytes", () => {
  const id = randomUUID(), payload = emailPayload("invitation-issued", "delivered@resend.dev", configuration, "x".repeat(43), new Date());
  const a = encryptPayload(payload, configuration.key, id), b = encryptPayload(payload, configuration.key, id);
  assert.notEqual(a, b); assert.deepEqual(decryptPayload(a, configuration.key, id), payload);
  assert.ok(!a.includes("delivered")); assert.throws(() => decryptPayload(a, configuration.key, randomUUID()));
  const bytes = Buffer.from(a, "base64url"); bytes[bytes.length - 1] ^= 1;
  assert.throws(() => decryptPayload(bytes.toString("base64url"), configuration.key, id));
  assert.throws(() => decryptPayload(a, "d".repeat(64), id));
});
test("Resend transport restricts destination, sender, recipients and idempotency", async () => {
  const id = randomUUID(), providerId = randomUUID(), payload = emailPayload("application-received", "delivered@resend.dev", configuration);
  let calls = 0;
  const provider = new ResendProvider(configuration, async (url, options) => {
    calls++; assert.equal(url, "https://api.resend.com/emails"); assert.equal(options?.redirect, "error"); assert.equal(options?.cache, "no-store"); assert.ok(options?.signal);
    assert.equal(new Headers(options?.headers).get("Idempotency-Key"), `veymont-staging/${id}`); assert.deepEqual(JSON.parse(String(options?.body)), payload);
    return Response.json({ id: providerId });
  });
  assert.equal(await provider.send(payload, id), providerId);
  await assert.rejects(provider.send({ ...payload, to: ["other@example.com"] }, id));
  await assert.rejects(provider.send({ ...payload, from: "other@example.com" }, id)); assert.equal(calls, 1);
});
test("provider failures are bounded, classified and redact upstream details", async () => {
  const payload = emailPayload("application-received", "delivered@resend.dev", configuration);
  for (const [status, retryable] of [[429, true], [500, true], [400, false], [403, false]] as const) {
    await assert.rejects(new ResendProvider(configuration, async () => new Response("sensitive-upstream", { status })).send(payload, randomUUID()), (error: unknown) => error instanceof EmailProviderError && error.retryable === retryable && !error.message.includes("sensitive"));
  }
  for (const response of [new Response("x".repeat(5000)), Response.json({ id: "invalid" })]) await assert.rejects(new ResendProvider(configuration, async () => response).send(payload, randomUUID()), EmailProviderError);
});
