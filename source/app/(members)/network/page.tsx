import Link from "next/link";
import { memberContent } from "@/lib/content/server";
import { directory } from "@/lib/content/store";
import { ReportContent } from "@/components/content/report";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const people = await memberContent((db, actor) => directory(db, actor, typeof q === "string" ? q : null));
  return <section><p className="eyebrow">Private member directory</p><h1>People, by invitation.</h1><p>Only members who have chosen to list a profile appear. Contact preferences belong to each member.</p><p><Link href="/profile">Manage your profile and privacy</Link></p><form className="admission-form" action="/network"><label className="field">Search by name or professional headline<input name="q" maxLength={80} defaultValue={typeof q === "string" ? q : ""} /></label><button className="button">Search directory</button></form><p>Up to 20 results per search.</p>{!people?.length && <p>No listed profiles match this search.</p>}{people?.map((person) => <article className="review-card" key={String(person.user_id)}><h2>{String(person.display_name)}</h2><p>{String(person.headline)}</p><p className="content-body">{String(person.bio)}</p>{Boolean(person.professional_url) && <p><a href={String(person.professional_url)} target="_blank" rel="noopener noreferrer">Professional profile</a></p>}<ReportContent profileUserId={String(person.user_id)} /></article>)}</section>;
}
