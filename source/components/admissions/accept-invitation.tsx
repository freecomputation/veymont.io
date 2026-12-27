"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
export function AcceptInvitation() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const token = String(new FormData(form).get("token") || "").trim();
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      const result = await response.json();
      if (!response.ok) { setMessage(result.message || "The invitation is unavailable."); return; }
      form.reset(); router.refresh();
    } catch { setMessage("The connection failed. Refresh your status before retrying."); }
    finally { setBusy(false); }
  }
  return <form method="post" className="admission-form" onSubmit={accept}>
    <label className="field">Invitation code<input name="token" type="password" autoComplete="off" spellCheck={false} required minLength={43} maxLength={43} pattern="[A-Za-z0-9_-]{43}" /><small>Use the code sent to your verified email by Veymont staff. Codes expire after 72 hours and can be used once.</small></label>
    {message && <p className="feedback" role="alert">{message}</p>}
    <div><button className="button" disabled={busy} type="submit">{busy ? "Accepting…" : "Accept invitation"}</button></div>
  </form>;
}
