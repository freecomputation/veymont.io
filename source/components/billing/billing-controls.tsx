"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
type Offer = { plan: "monthly" | "annual"; amount: number };
export function BillingControls({ offers, hasCustomer, termsUrl, termsVersion }: { offers: Offer[]; hasCustomer: boolean; termsUrl: string; termsVersion: string }) {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function action(scope: "checkout" | "portal" | "reconcile", plan?: Offer["plan"]) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/billing/${scope}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(scope === "checkout" ? { plan, termsAccepted: consent, termsVersion } : {}) });
      const data = await response.json();
      if (!response.ok) { setMessage(data.message || "Billing is temporarily unavailable."); return; }
      if (scope === "reconcile") { setMessage("Billing status refreshed."); router.refresh(); }
      else if (typeof data.url === "string") window.location.assign(data.url);
      else setMessage("Billing is temporarily unavailable. Check your status before retrying.");
    } catch { setMessage("The connection failed. Refresh your billing status before starting another checkout."); }
    finally { setBusy(false); }
  }
  return <div className="admission-form">
    {offers.length > 0 && <>
      <label className="checkbox-field"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={busy} /><span>I have read and accept the <a href={termsUrl}>membership terms</a>. This checkout is in test mode.</span></label>
      <div className="actions">{offers.map((offer) => <button className="button" key={offer.plan} type="button" disabled={busy || !consent} onClick={() => action("checkout", offer.plan)}>
        Test {offer.plan} · {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(offer.amount / 100)}{offer.plan === "monthly" ? "/month" : "/year"}
      </button>)}</div>
    </>}
    <div className="actions">
      {hasCustomer && <button className="button" type="button" disabled={busy} onClick={() => action("portal")}>Manage or cancel subscription</button>}
      <button type="button" className="button secondary" disabled={busy} onClick={() => action("reconcile")}>{busy ? "Checking…" : "Refresh billing status"}</button>
    </div>
    {message && <p role="status" className="feedback">{message}</p>}
  </div>;
}
