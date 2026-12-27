"use client";
import Link from "next/link";
import {clearPrivateRecovery,broadcastAccountChange} from "./private-drafts";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { studyReturnPath } from "@/lib/school/return-path";

const subscribeHydration=()=>()=>{};
async function accountRequest(data: Record<string, unknown>) {
  const response = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Please try again.");
  return result;
}
export function AccountForm({ mode, returnTo, preservesStudy = false }: { mode: "sign-in" | "join" | "recover"; returnTo?: string; preservesStudy?: boolean }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [recovery, setRecovery] = useState<{ username: string; recoveryCode: string } | null>(null);
  const [saved, setSaved] = useState(false), [copied, setCopied] = useState(false);
  const ready=useSyncExternalStore(subscribeHydration,()=>true,()=>false);
 const destination = studyReturnPath(returnTo);
  const suffix = `?return_to=${encodeURIComponent(destination)}`;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = event.currentTarget, values = new FormData(form);
    if (mode !== "sign-in" && values.get("password") !== values.get("confirmPassword")) { setError("Your passwords do not match."); setBusy(false); return; }
    try {
      const result = await accountRequest({ action: mode, username: values.get("username"), displayName: values.get("displayName"), password: values.get("password"), recoveryCode: values.get("recoveryCode") });
      form.reset();broadcastAccountChange(mode==="recover"?null:result.username);
      if (result.recoveryCode) setRecovery({ username: result.username, recoveryCode: result.recoveryCode });
      else window.location.assign(destination);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (recovery) return <section className="account-card" aria-label="Save your recovery code">
    <p className="small-caps gold">{mode === "join" ? "YOUR STUDY ACCOUNT IS READY" : "YOUR PASSWORD HAS BEEN RESET"}</p>
    <h1>Keep your way back.</h1>
    <p>Save this recovery code in a password manager or another safe place. You will need your username and this code if you forget your password. We do not send recovery emails.</p>
    <p>Username: <strong>{recovery.username}</strong></p>
    <code className="recovery-code">{recovery.recoveryCode.match(/.{1,8}/g)?.join("-")}</code>
    <button type="button" className="text-button" onClick={async () => { try { await navigator.clipboard.writeText(`Veymont username: ${recovery.username}\nRecovery code: ${recovery.recoveryCode}`); setCopied(true); } catch { setError("Select the code above and copy it to a safe place."); } }}>{copied ? "Copied" : "Copy username and code"}</button>
    <p className="secondary-text">This code is shown once. {mode === "recover" && "Your previous code and all signed-in sessions have been revoked."}</p>
    <label className="reading-confirmation"><input type="checkbox" checked={saved} onChange={e => setSaved(e.target.checked)} />I have saved my username and recovery code.</label>
    {error && <p role="alert" className="school-notice">{error}</p>}
    <button className="school-button" disabled={!saved} onClick={() => window.location.assign(mode === "join" ? destination : `/sign-in${suffix}`)}>{mode === "join" ? "Continue my study" : "Sign in with my new password"}</button>
  </section>;
  return <section className="account-card">
    <p className="small-caps gold">STUDENT ACCOUNT</p>
    <h1>{mode === "join" ? "A place for your study." : mode === "recover" ? "Return to your study." : "Welcome back."}</h1>
    <p>{mode === "join" ? "Save your notes, examinations, and papers as your understanding grows. The entire school is free." : mode === "recover" ? "Use the recovery code you saved when you created your account. Resetting your password signs out every device and gives you a new recovery code." : "Sign in for your previous courses, papers and notes. My Notebook saves work separately in your browser."}</p>
    {preservesStudy && mode === "join" && <p className="school-notice">Your existing study record from this signed-in session will stay with your new Veymont account.</p>}
    <form method="post" action="/api/account" className="paper-form account-form" onSubmit={submit} aria-busy={!ready||busy}>
      <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={30} pattern="[a-zA-Z0-9_]+" required aria-describedby={mode === "join" ? "username-help" : undefined} /></label>
      {mode === "join" && <><p id="username-help" className="field-help">3–30 letters, numbers, or underscores. Keep your username with your password.</p><label>Display name<input name="displayName" autoComplete="nickname" minLength={2} maxLength={80} required /></label></>}
      {mode === "recover" && <label>Recovery code<input name="recoveryCode" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={100} required /></label>}
      <label>{mode === "recover" ? "New password" : "Password"}<input name="password" type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} minLength={mode === "sign-in" ? 1 : 15} maxLength={128} required aria-describedby={mode !== "sign-in" ? "password-help" : undefined} /></label>
      {mode !== "sign-in" && <><p id="password-help" className="field-help">15–128 characters. A few unrelated words work well. Spaces and symbols are welcome.</p><label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={15} maxLength={128} required /></label></>}
      {error && <p className="school-notice" role="alert">{error}</p>}
      <button className="school-button" disabled={!ready||busy}>{!ready?"Preparing sign-in…":busy ? "One moment…" : mode === "join" ? "Create my free account" : mode === "recover" ? "Reset my password" : "Sign in"}</button>
      <noscript>Account forms need JavaScript enabled. You can still read lessons without signing in.</noscript>
    </form>
    <nav className="account-links" aria-label="Account options">{mode !== "sign-in" && <Link href={`/sign-in${suffix}`}>Already have an account? Sign in</Link>}{mode !== "join" && <Link href={`/join${suffix}`}>Create a free account</Link>}{mode === "sign-in" && <Link href={`/recover${suffix}`}>Forgot your password?</Link>}<a href="/courses">Study without signing in</a></nav>
  </section>;
}
export function SignOutButton() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <div>{error && <p className="school-notice" role="alert">{error}</p>}<button className="school-button outline" disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await accountRequest({ action: "sign-out" }); clearPrivateRecovery(); window.location.assign(new URL("/",window.location.origin).href); } catch (e) { setError((e as Error).message); setBusy(false); } }}>{busy ? "Signing out…" : "Sign out of this device"}</button></div>;
}
