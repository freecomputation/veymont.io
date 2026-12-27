import { HomeWorkspace } from "@/components/workspace/home-workspace";
import { MemberActivity } from "@/components/community/member-activity";
import { MemberHomeIntro } from "@/components/community/member-home";
import Link from "next/link";
import { memberContent } from "@/lib/content/server";
import { listPublished } from "@/lib/content/store";
import { PublicationCards } from "@/components/content/publication";
export default async function Page() {
  const items = await memberContent((db, actor) => listPublished(db, actor));
  return <section><MemberHomeIntro><HomeWorkspace/></MemberHomeIntro><MemberActivity/><h2>Latest intelligence</h2><PublicationCards items={items?.filter((item) => item.kind === "briefing").slice(0, 3) || []} empty="The first reviewed briefing will appear here when published." /><h2>Open opportunities</h2><PublicationCards items={items?.filter((item) => item.kind === "opportunity").slice(0, 3) || []} empty="No verified opportunities are currently open." /><p><Link href="/profile">Choose what to share in the member directory</Link></p></section>;
}
