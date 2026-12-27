import { memberContent } from "@/lib/content/server";
import { listPublished } from "@/lib/content/store";
import { PublicationCards } from "@/components/content/publication";
export default async function Page() {
  const items = await memberContent((db, actor) => listPublished(db, actor, "briefing"));
  return <section><p className="eyebrow">Member area</p><h1>Intelligence</h1><PublicationCards items={items} empty="The first briefing will appear here after editorial review." /></section>;
}
