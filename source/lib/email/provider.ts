import { emailAddress, type EmailConfiguration } from "./config.ts";
import type { EmailPayload } from "./payload.ts";
export class EmailProviderError extends Error {
  retryable: boolean;
  constructor(retryable: boolean) { super("email_provider_unavailable"); this.retryable = retryable; }
}
export interface EmailProvider { send(payload: EmailPayload, id: string): Promise<string> }
export class ResendProvider implements EmailProvider {
  private configuration: EmailConfiguration;
  private fetcher: typeof fetch;
  constructor(configuration: EmailConfiguration, fetcher: typeof fetch = fetch) { this.configuration = configuration; this.fetcher = fetcher; }
  async send(payload: EmailPayload, id: string): Promise<string> {
    if (!/^[a-f0-9-]{36}$/.test(id) || payload.from !== this.configuration.from || payload.to.length !== 1 || !emailAddress(payload.to[0]) || !this.configuration.recipients.includes(payload.to[0])) throw new EmailProviderError(false);
    try {
      const response = await this.fetcher("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${this.configuration.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `veymont-staging/${id}` }, body: JSON.stringify(payload), redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!response.ok) { await response.body?.cancel(); throw new EmailProviderError(response.status === 429 || response.status === 408 || response.status === 409 || response.status >= 500); }
      if (!response.body) throw new EmailProviderError(true);
      const reader = response.body.getReader(); let bytes = new Uint8Array(0);
      try { while (true) { const { value, done } = await reader.read(); if (done) break; if (bytes.length + value.length > 4096) { await reader.cancel(); throw new EmailProviderError(true); } const next = new Uint8Array(bytes.length + value.length); next.set(bytes); next.set(value, bytes.length); bytes = next; } }
      finally { reader.releaseLock(); }
      const result = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      if (typeof result?.id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(result.id)) throw new EmailProviderError(true);
      return result.id;
    } catch (error) { if (error instanceof EmailProviderError) throw error; throw new EmailProviderError(true); }
  }
}
