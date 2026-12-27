import Link from "next/link";
import { SavePublication } from "@/components/workspace/reading-list";
import type { Publication } from "@/lib/content/store";
import { ReportContent } from "./report";
export const publicationPath = (item: Pick<Publication, "kind" | "slug">) => `/${item.kind === "briefing" ? "intelligence" : "opportunities"}/${item.slug}`;
export function PublicationCards({ items, empty = "No publications are available yet." }: { items: Publication[] | null; empty?: string }) {
  return !items?.length ? <p>{empty}</p> : <div>{items.map((item) => <article className="review-card" key={item.id}><p className="eyebrow">{item.kind} · {item.published_at.toLocaleDateString("en-US", { timeZone: "UTC" })}</p><h2><Link href={publicationPath(item)}>{item.title}</Link></h2><p>{item.summary}</p></article>)}</div>;
}
export function PublicationBody({ item }: { item: Publication }) {
  return <article><p className="eyebrow">{item.kind} · Revision {item.version}</p><h1>{item.title}</h1><p>{item.summary}</p><p>By {item.data.byline} · Published {item.published_at.toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "long" })} UTC</p>
    {item.kind === "opportunity" && <dl className="review-card">{Object.entries({ Category: item.data.category, Eligibility: item.data.eligibility, Location: item.data.location, Compensation: item.data.compensation, Deadline: item.data.deadline || "Not specified by the source", "Reverification due": item.data.expiresOn }).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
    <SavePublication publicationId={item.id}/><div className="content-body">{item.data.body}</div><h2>Sources</h2><ul>{item.data.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></li>)}</ul><p>Disclosure: {item.data.disclosure}</p><p><a href={`/api/content/download?kind=${item.kind}&slug=${item.slug}`}>Download this revision as text</a></p><ReportContent publicationId={item.id} />
  </article>;
}
