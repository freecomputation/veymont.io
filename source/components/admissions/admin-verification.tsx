"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useClerk, useReverification } from "@clerk/nextjs";
import { isReverificationCancelledError } from "@clerk/nextjs/errors";

export function AdminVerification({ needsEnrollment }: { needsEnrollment: boolean }) {
  const router = useRouter();
  const clerk = useClerk();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const verifySession = useReverification(() => fetch("/api/admin/verify", {
    method: "POST", headers: { "Content-Type": "application/json" },
    credentials: "same-origin", cache: "no-store", body: "{}",
  }));
  async function verify() {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage("");
    try {
      const response = await verifySession();
      if (!response) { setMessage("Verification was not completed. No staff action was performed."); return; }
      const data = await response.json();
      if (!response.ok || data.verified !== true) { setMessage(data.message || "Staff access could not be verified. Check your account security or sign in again."); return; }
      router.refresh();
    } catch (error) {
      setMessage(isReverificationCancelledError(error)
        ? "Verification cancelled. No staff action was performed."
        : "Verification is unavailable. Try again or sign in again.");
    } finally { pending.current = false; setBusy(false); }
  }
  return <>
    <p>{needsEnrollment ? "Your staff account needs two-factor authentication. Open account security, add a supported second factor, then verify to continue." : "Your staff session needs a fresh multi-factor check before you can view applications or perform administrative actions."}</p>
    <div className="review-controls">
      <button className="button" type="button" disabled={busy} onClick={() => clerk.openUserProfile()}>Account security</button>
      <button className="button" type="button" disabled={busy} onClick={() => void verify()}>{busy ? "Verifying…" : "Verify and continue"}</button>
    </div>
    {message && <p className="feedback" role="alert">{message}</p>}
  </>;
}
