"use client";
import { useRef, useState, type FormEvent } from "react";
import { DIRECTORY_CONSENT_VERSION } from "@/lib/content/validation";
export function Profile({ initial }: { initial: Record<string, unknown> | null }) {
  const [form, setForm] = useState({ displayName: String(initial?.display_name || ""), headline: String(initial?.headline || ""), bio: String(initial?.bio || ""), professionalUrl: String(initial?.professional_url || ""), contactPreference: String(initial?.contact_preference || "none"), listed: initial?.listed === true });
  const [consent, setConsent] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const pending = useRef(false);
  async function save(mode: "save" | "hide" | "erase") {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/content/profile", { method: mode === "erase" ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mode === "save" ? { ...form, consentAccepted: consent, consentVersion: DIRECTORY_CONSENT_VERSION } : mode === "hide" ? { listed: false } : {}) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.message || "Profile changes could not be saved."); return; }
      if (mode === "erase") setForm({ displayName: "", headline: "", bio: "", professionalUrl: "", contactPreference: "none", listed: false });
      if (mode === "hide") setForm({ ...form, listed: false });
      setMessage(mode === "erase" ? "Your directory profile fields have been erased." : mode === "hide" ? "Your profile is hidden." : "Your profile choices were saved.");
    } catch { setMessage("The connection failed. Please try again."); }
    finally { pending.current = false; setBusy(false); }
  }
  return <><p>Your profile starts private. Listing shares your chosen name, headline and biography with verified members. Your account email is never included. A professional link is shown only when you enable it. Avoid placing private contact details in your biography.</p>
    {initial?.moderated === true && <p className="feedback">Staff have hidden this profile pending review. You can still erase or edit your information.</p>}
    <form className="admission-form" onSubmit={(e: FormEvent) => { e.preventDefault(); void save("save"); }}>
      {(["displayName", "headline", "bio", "professionalUrl"] as const).map((key) => <label className="field" key={key}>{({ displayName: "Display name", headline: "Professional headline", bio: "Biography", professionalUrl: "Professional profile URL (optional)" })[key]}<textarea value={form[key]} required={key === "displayName" || key === "headline"} maxLength={key === "displayName" ? 100 : key === "headline" ? 160 : key === "bio" ? 1000 : 2048} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>)}
      <label className="field">Contact preference<select value={form.contactPreference} onChange={(e) => setForm({ ...form, contactPreference: e.target.value })}><option value="none">Do not show a contact link</option><option value="professional-profile">Show my professional profile link</option></select></label>
      <label className="checkbox-field"><input type="checkbox" checked={form.listed} onChange={(e) => setForm({ ...form, listed: e.target.checked })} />List my profile in the private member directory while eligible</label>
      {form.listed && <label className="checkbox-field"><input type="checkbox" checked={consent} required onChange={(e) => setConsent(e.target.checked)} /><span>I consent to sharing these fields with other verified members. I can hide or erase my directory profile at any time.</span></label>}
      <button className="button" disabled={busy || (form.listed && !consent)}>Save profile choices</button>
    </form><div className="actions"><button className="button secondary" disabled={busy} onClick={() => save("hide")}>Hide profile now</button><button className="button secondary" disabled={busy} onClick={() => save("erase")}>Erase directory profile fields</button></div>
    <p>These controls remain available after paid access ends. Erasing a profile does not cancel billing or delete your sign-in account.</p>{message && <p role="status" className="feedback">{message}</p>}
  </>;
}
