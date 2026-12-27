import { memberContent } from "@/lib/content/server";
import { listPublished } from "@/lib/content/store";
import { PublicationCards } from "@/components/content/publication";
export default async function Page() {
  const items = await memberContent((db, actor) => listPublished(db, actor, "briefing"));
  return <section><p className="eyebrow">Member library</p><h1>Research archive.</h1><p>Read the latest published revision of each briefing. Each article includes its sources, disclosure and a text download.</p><PublicationCards items={items} empty="Published briefings will be collected here." /></section>;
}
