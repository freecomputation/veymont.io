"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useClerk, useReverification } from "@clerk/nextjs";
import { isReverificationCancelledError } from "@clerk/nextjs/errors";

type Application = { id: string; full_name: string; email: string; background: string; interests: string; contribution: string; status: string; accepted_at: string | null; invitation_id: string | null; invitation_expires_at: string | null };
type Issued = { emailQueued: boolean; invitationId: string; token: string; expiresAt: string; recipientEmail: string };
type Snapshot = { page: number; revision: number; rows: Application[]; error: string };
async function fetchApplications(page: number, signal: AbortSignal): Promise<Application[]> {
  const response = await fetch(`/api/admin/applications?page=${page}`, { cache: "no-store", credentials: "same-origin", signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || (response.status === 403 ? "Staff verification is required. Select Verify staff session, or review account security." : "Applications are unavailable."));
  if (!Array.isArray(data.applications)) throw new Error("The application list could not be read. Please refresh.");
  return data.applications;
}
export function AdminAdmissions() {
  const clerk = useClerk();
  const pending = useRef(false);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [issued, setIssued] = useState<Issued | null>(null);
  const loading = snapshot?.page !== page || snapshot?.revision !== revision;
  const rows = loading ? [] : snapshot.rows;
  const queueError = loading ? "" : snapshot.error;
  const staffRequest = useReverification((path: string, body: unknown) => fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" },
    credentials: "same-origin", cache: "no-store", body: JSON.stringify(body),
  }));
  useEffect(() => {
    const controller = new AbortController();
    // Do not open factor prompts on mount. Queue errors offer an explicit verify
    // button; only a user-initiated action starts the provider's challenge UI.
    fetchApplications(page, controller.signal).then((applications) => {
      if (!controller.signal.aborted) setSnapshot({ page, revision, rows: applications, error: "" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSnapshot({ page, revision, rows: [], error: error instanceof Error ? error.message : "Could not load applications." });
    });
    return () => controller.abort();
  }, [page, revision]);
  async function action(path: string, body: unknown) {
    if (pending.current || loading) return;
    pending.current = true; setBusy(true); setMessage(""); setIssued(null);
    try {
      // Server reverification responses occur before the operation executes.
      // The SDK may retry after a successful factor check, not after arbitrary errors.
      const response = await staffRequest(path, body);
      if (!response) { setMessage("Verification was not completed. No staff action was performed."); return; }
      const data = await response.json();
      if (!response.ok) { setMessage(data.message || "The operation was not completed. Verify your staff session and try again."); return; }
      if (data.token) setIssued(data);
      setRevision((value) => value + 1);
    } catch (error) {
      setMessage(isReverificationCancelledError(error)
        ? "Verification cancelled. No staff action was performed."
        : "The connection failed. Refresh before retrying. Reissuing a code invalidates previous unused codes.");
    } finally { pending.current = false; setBusy(false); }
  }
  function review(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action(`/api/admin/applications/${id}/review`, { decision: form.get("decision"), reason: form.get("reason") });
  }
  function movePage(next: number) {
    if (pending.current || loading || next < 0 || next > 1000) return;
    setIssued(null); setMessage(""); setPage(next);
  }
  return <>
    {message && <p className="feedback" role="alert">{message}</p>}
    {queueError && <p className="feedback" role="alert">{queueError}</p>}
    {loading && <p role="status">Loading applications…</p>}
    {issued && <aside className="notice"><h2>Invitation issued.</h2><p>Deliver only to <strong>{issued.recipientEmail}</strong> using an approved private channel. {issued.emailQueued ? "A staging email was queued for this approved test recipient. Queueing does not confirm delivery; check the email queue and provider status." : "No email was queued for this recipient."} The code is shown once and is not retained in plaintext by Veymont.</p><code className="invitation-code">{issued.token}</code><p>Expires: {new Date(issued.expiresAt).toUTCString()}. Recipient enters it at /onboarding.</p><button className="button" type="button" onClick={() => setIssued(null)}>Hide code</button></aside>}
    <div aria-busy={busy || loading}>
      {rows.map((item) => <article className="review-card" key={item.id}><h2>{item.full_name}</h2><p>{item.email} · {item.status}{item.accepted_at ? " · invitation accepted" : ""}</p>
        <dl><dt>Background</dt><dd>{item.background}</dd><dt>Interests</dt><dd>{item.interests}</dd><dt>Contribution</dt><dd>{item.contribution}</dd></dl>
        {item.status === "pending" && <form className="review-controls" onSubmit={(event) => review(event, item.id)}><label>Decision <select name="decision" disabled={busy}><option value="approved">Approve</option><option value="rejected">Reject</option></select></label><label>Reason <select name="reason" disabled={busy}><option value="aligned">Aligned</option><option value="incomplete">Incomplete</option><option value="not_aligned">Not aligned</option><option value="conduct">Conduct</option></select></label><button className="button" disabled={busy} type="submit">Record review</button></form>}
        {item.status === "approved" && !item.accepted_at && <div className="review-controls"><button className="button" type="button" disabled={busy} onClick={() => void action(`/api/admin/applications/${item.id}/invitations`, {})}>{item.invitation_id ? "Replace invitation" : "Issue invitation"}</button>{item.invitation_id && <button className="button" type="button" disabled={busy} onClick={() => void action(`/api/admin/invitations/${item.invitation_id}/revoke`, {})}>Revoke unused invitation</button>}</div>}
      </article>)}
    </div>
    {!loading && !rows.length && !queueError && <p>No applications on this page.</p>}
    <div className="review-controls">
      <button className="button" type="button" disabled={busy || loading || page === 0} onClick={() => movePage(page - 1)}>Previous</button>
      <span>Page {page + 1}</span>
      <button className="button" type="button" disabled={busy || loading || rows.length < 25 || page >= 1000} onClick={() => movePage(page + 1)}>Next</button>
      <button className="button" type="button" disabled={busy || loading} onClick={() => { setMessage(""); setRevision((value) => value + 1); }}>Refresh</button>
      <button className="button" type="button" disabled={busy || loading} onClick={() => void action("/api/admin/verify", {})}>Verify staff session</button>
      <button className="button" type="button" disabled={busy} onClick={() => clerk.openUserProfile()}>Account security</button>
    </div>
  </>;
}
