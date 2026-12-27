"use client";
import { useRef, useState } from "react";
import { useReverification } from "@clerk/nextjs";
type Queue = { status: string; count: number; oldest: string };
export function EmailConsole() {
  const [queue, setQueue] = useState<Queue[] | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const pending = useRef(false);
  const send = useReverification((process: boolean) => fetch("/api/admin/email", { method: process ? "POST" : "GET", cache: "no-store", headers: { "Content-Type": "application/json" }, body: process ? "{}" : undefined }));
  async function load(process: boolean) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage("");
    try { const response = await send(process); if (!response) throw new Error("Verification was not completed."); const data = await response.json(); if (!response.ok) throw new Error(data.message || "Email status is unavailable."); setQueue(data.queue); if (process) setMessage("One due message was checked. Provider acceptance does not confirm inbox delivery."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "The operation could not be completed."); }
    finally { pending.current = false; setBusy(false); }
  }
  return <section><h2>Staging email</h2><p>Only configured test recipients can receive these messages. Use the operator delivery job for regular queue processing.</p><div className="actions"><button disabled={busy} className="button secondary" onClick={() => load(false)}>Check queue</button><button disabled={busy} className="button" onClick={() => load(true)}>Process one due test email</button></div>{message && <p role="status" className="feedback">{message}</p>}{queue && (queue.length ? <ul>{queue.map((row) => <li key={row.status}>{row.status}: {row.count}</li>)}</ul> : <p>The queue is empty.</p>)}</section>;
}
