"use client";
import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: { sitekey: string; action: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void }): string;
      reset(id: string): void;
      remove(id: string): void;
    };
  }
}
export function ApplicationForm({ siteKey, privacyUrl, privacyVersion, nonce }: { siteKey: string; privacyUrl: string; privacyVersion: string; nonce?: string }) {
  const router = useRouter();
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!ready || !container.current || !window.turnstile) return;
    widget.current = window.turnstile.render(container.current, {
      sitekey: siteKey, action: "apply", callback: setToken,
      "expired-callback": () => setToken(""), "error-callback": () => setToken(""),
    });
    return () => { if (widget.current !== null) window.turnstile?.remove(widget.current); widget.current = null; };
  }, [ready, siteKey]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    const fields = new FormData(event.currentTarget);
    const payload = Object.fromEntries(["fullName", "background", "interests", "contribution"].map((key) => [key, fields.get(key)]));
    try {
      const response = await fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, privacyAccepted: fields.get("privacy") === "on", privacyVersion, turnstileToken: token }) });
      const result = await response.json();
      if (!response.ok || result.received !== true) { setMessage(result.message || "The application could not be submitted."); return; }
      router.push("/onboarding"); router.refresh();
    } catch { setMessage("The connection failed. Check your application status before trying again."); }
    finally { setBusy(false); setToken(""); if (widget.current !== null) window.turnstile?.reset(widget.current); }
  }
  return <form className="admission-form" onSubmit={submit}>
    <label className="field">Full name<input name="fullName" autoComplete="name" required minLength={2} maxLength={100} /></label>
    <label className="field">Your professional background<textarea name="background" required minLength={20} maxLength={3000} /><small>Your current work and relevant experience. Please do not include sensitive personal information.</small></label>
    <label className="field">Your interests in digital assets<textarea name="interests" required minLength={10} maxLength={1000} /></label>
    <label className="field">What would you like to contribute?<textarea name="contribution" required minLength={20} maxLength={3000} /></label>
    <label className="checkbox-field"><input type="checkbox" name="privacy" required /><span>I have read the <a href={privacyUrl}>application privacy notice</a> and agree to the processing described for my application. This is not marketing consent.</span></label>
    <Script nonce={nonce} src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} onError={() => setMessage("Verification could not load. Please try again later.")} />
    <div ref={container} />
    {message && <p className="feedback" role="alert">{message}</p>}
    <div><button className="button" type="submit" disabled={busy || !token}>{busy ? "Submitting…" : "Submit introduction"}</button></div>
    <p>No payment will be taken. Your status is available in your account; automated confirmation email is not enabled in this release.</p>
  </form>;
}
