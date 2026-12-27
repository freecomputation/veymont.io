"use client";
import { useRef, useState, type FormEvent } from "react";
import { UserButton, useReverification } from "@clerk/nextjs";
import type { Revision } from "@/lib/content/validation";
type Draft = { id: string; publication_id: string; kind: string; slug: string; version: number; status: string; data: Revision };
type Report = { id: string; publication_id: string | null; profile_user_id: string | null; reason: string; detail: string; publication_slug: string | null; publication_title: string | null; publication_version: number | null; publication_excerpt: string | null; profile_name: string | null; profile_headline: string | null; profile_bio: string | null };
const blank = { title: "", summary: "", byline: "", disclosure: "", body: "", sources: [{ title: "", url: "" }], category: "job", eligibility: "", location: "", compensation: "", deadline: "", expiresOn: "" };
export function Editor({ admin }: { admin: boolean }) {
  const [drafts, setDrafts] = useState<Draft[]>([]), [reports, setReports] = useState<Report[]>([]);
  const [form, setForm] = useState(blank), [kind, setKind] = useState("briefing"), [slug, setSlug] = useState(""), [publicationId, setPublicationId] = useState<string>();
  const [reviewed, setReviewed] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [loaded, setLoaded] = useState(false);
  const pending = useRef(false);
  const verifiedFetch = useReverification((path: string, body?: unknown) => fetch(path, { method: body === undefined ? "GET" : "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }));
  async function request(path: string, body?: unknown) {
    const response = await verifiedFetch(path, body);
    if (!response) throw new Error("Verification was not completed.");
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Verify your staff session and try again.");
    return data;
  }
  async function refresh() { setDrafts(await request("/api/editor/revisions")); if (admin) setReports(await request("/api/editor/reports")); setLoaded(true); }
  async function action(work: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage("");
    try { await work(); } catch (error) { setMessage(error instanceof Error ? error.message : "The operation could not be completed."); }
    finally { pending.current = false; setBusy(false); }
  }
  function edit(row?: Draft) {
    setPublicationId(row?.publication_id); setKind(row?.kind || "briefing"); setSlug(row?.slug || ""); setReviewed(false);
    setForm(row ? { ...blank, ...Object.fromEntries(Object.entries(row.data).map(([key, value]) => [key, value ?? ""])) } as typeof blank : blank);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    await action(async () => {
      const revision = kind === "briefing" ? { ...form, category: null, eligibility: null, location: null, compensation: null, deadline: null, expiresOn: null, sourcesReviewed: reviewed } : { ...form, sourcesReviewed: reviewed };
      await request("/api/editor/revisions", { publicationId, kind, slug, revision });
      await refresh(); edit(); setMessage("A new draft revision was saved. Submit it for review when ready.");
    });
  }
  return <>
    <div className="account-toolbar"><UserButton /><button className="button" disabled={busy} onClick={() => action(refresh)}>Verify access and load workspace</button></div>
    <p>Enable MFA in account security. Each save creates a new revision. Publishing requires administrator review; published versions remain in the history.</p>
    {message && <p role="status" className="feedback">{message}</p>}
    {loaded && <>
      <h2>{publicationId ? "Revise publication" : "New publication"}</h2>
      <form className="admission-form" onSubmit={save}>
        <label className="field">Type<select value={kind} disabled={busy || Boolean(publicationId)} onChange={(e) => setKind(e.target.value)}><option value="briefing">Intelligence briefing</option><option value="opportunity">Opportunity</option></select></label>
        <label className="field">Address<input value={slug} disabled={busy || Boolean(publicationId)} onChange={(e) => setSlug(e.target.value)} pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={100} required /><small>Lowercase words separated by hyphens.</small></label>
        {(["title", "summary", "byline", "disclosure", "body"] as const).map((key) => <label className="field" key={key}>{key === "disclosure" ? "Conflicts and disclosure (write None if applicable)" : key === "body" ? "Full text" : key}<textarea value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required maxLength={key === "body" ? 40000 : key === "title" ? 180 : key === "summary" ? 500 : key === "byline" ? 100 : 1000} /></label>)}
        <fieldset><legend>Sources</legend>{form.sources.map((source, index) => <div className="review-card" key={index}>
          <label className="field">Source title<input required maxLength={200} value={source.title} onChange={(e) => setForm({ ...form, sources: form.sources.map((item, i) => i === index ? { ...item, title: e.target.value } : item) })} /></label>
          <label className="field">Source URL<input type="url" required maxLength={2048} value={source.url} onChange={(e) => setForm({ ...form, sources: form.sources.map((item, i) => i === index ? { ...item, url: e.target.value } : item) })} /></label>
          {form.sources.length > 1 && <button type="button" onClick={() => setForm({ ...form, sources: form.sources.filter((_, i) => i !== index) })}>Remove source {index + 1}</button>}
        </div>)}<button type="button" disabled={form.sources.length >= 12} onClick={() => setForm({ ...form, sources: [...form.sources, { title: "", url: "" }] })}>Add source</button></fieldset>
        {kind === "opportunity" && <>
          <label className="field">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{["job", "grant", "bounty", "collaboration"].map((value) => <option key={value}>{value}</option>)}</select></label>
          {(["eligibility", "location", "compensation"] as const).map((key) => <label className="field" key={key}>{key}<input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} maxLength={key === "location" ? 200 : key === "compensation" ? 1000 : 2000} /></label>)}
          <label className="field">Application deadline, if known (UTC)<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></label>
          <label className="field">Remove unless reverified by (UTC, within 90 days)<input type="date" required value={form.expiresOn} onChange={(e) => setForm({ ...form, expiresOn: e.target.value })} /></label>
        </>}
        <label className="checkbox-field"><input type="checkbox" checked={reviewed} required onChange={(e) => setReviewed(e.target.checked)} /><span>I checked the sources, factual claims, eligibility and disclosures for this revision.</span></label>
        <div className="actions"><button className="button" disabled={busy || !reviewed}>Save new draft revision</button><button type="button" className="button secondary" disabled={busy} onClick={() => edit()}>Clear form</button></div>
      </form>
      <h2>Revisions</h2>{drafts.length === 0 && <p>No drafts have been created.</p>}
      {drafts.map((row) => <article className="review-card" key={row.id}><p className="eyebrow">{row.kind} · v{row.version} · {row.status}</p><h3>{row.data.title}</h3><p>{row.data.summary}</p><details><summary>Review full revision</summary><p className="content-body">{row.data.body}</p><p>By {row.data.byline} · Disclosure: {row.data.disclosure}</p>{row.data.sources.map((source) => <p key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></p>)}{row.kind === "opportunity" && <p>Eligibility: {row.data.eligibility}. Location: {row.data.location}. Compensation: {row.data.compensation}. Deadline: {row.data.deadline || "Not specified"}. Review by: {row.data.expiresOn} UTC.</p>}</details>
        <div className="actions"><button disabled={busy} onClick={() => edit(row)}>Create revision from this</button>{row.status === "draft" && <button disabled={busy} onClick={() => action(async () => { await request(`/api/editor/revisions/${row.id}`, { action: "submit" }); await refresh(); })}>Submit for review</button>}{admin && row.status === "review" && <button disabled={busy} onClick={() => action(async () => { await request(`/api/editor/revisions/${row.id}`, { action: "publish" }); await refresh(); })}>Approve and publish</button>}{admin && row.status === "published" && <button disabled={busy} onClick={() => action(async () => { await request(`/api/editor/revisions/${row.id}`, { action: "unpublish" }); await refresh(); })}>Unpublish if current</button>}</div>
      </article>)}
      {admin && <><h2>Member reports</h2>{reports.length === 0 && <p>No open reports.</p>}{reports.map((report) => <ReportReview key={report.id} report={report} busy={busy} resolve={(resolution, hide) => action(async () => { await request(`/api/editor/reports/${report.id}`, { resolution, hide }); await refresh(); })} />)}</>}
    </>}
  </>;
}
function ReportReview({ report, busy, resolve }: { report: Report; busy: boolean; resolve: (resolution: string, hide: boolean) => Promise<void> }) {
  const [resolution, setResolution] = useState(""), [hide, setHide] = useState(false);
  return <form className="review-card admission-form" onSubmit={(e) => { e.preventDefault(); void resolve(resolution, hide); }}><h3>{report.reason}</h3><p>{report.detail}</p><details><summary>Inspect current reported content</summary>{report.publication_id ? <><p>{report.publication_title || "Publication is no longer published"} · {report.publication_slug} · Revision {report.publication_version || "unavailable"}</p><p className="content-body">{report.publication_excerpt}</p><p>Excerpt limited to 3,000 characters. Review the full revision in the publishing workspace before resolving a factual concern.</p></> : <><p>{report.profile_name || "Profile fields have been erased"} · {report.profile_headline}</p><p className="content-body">{report.profile_bio}</p></>}<p>This shows the current content, which may have changed since the report.</p></details><label className="field">Resolution<textarea required minLength={10} maxLength={1000} value={resolution} onChange={(e) => setResolution(e.target.value)} /></label><label className="checkbox-field"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />Hide reported content</label><button className="button" disabled={busy}>Resolve report</button></form>;
}
