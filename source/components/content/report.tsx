"use client";
import { useState, type FormEvent } from "react";
export function ReportContent({ publicationId, profileUserId }: { publicationId?: string; profileUserId?: string }) {
  const [reason, setReason] = useState("outdated"), [detail, setDetail] = useState(""), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return; setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/content/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publicationId, profileUserId, reason, detail }) });
      const data = await response.json();
      setMessage(response.ok ? "Your report was received for staff review." : data.message || "The report could not be submitted.");
      if (response.ok) setDetail("");
    } catch { setMessage("The connection failed. Please try again."); }
    finally { setBusy(false); }
  }
  return <details><summary>Report a concern</summary><form className="admission-form" onSubmit={submit}><label className="field">Reason<select value={reason} onChange={(e) => setReason(e.target.value)}>{["outdated", "inappropriate", "privacy", "other"].map((value) => <option key={value}>{value}</option>)}</select></label><label className="field">Details<textarea minLength={10} maxLength={2000} required value={detail} onChange={(e) => setDetail(e.target.value)} /></label><button className="button" disabled={busy}>Send report to staff</button>{message && <p role="status">{message}</p>}</form></details>;
}
