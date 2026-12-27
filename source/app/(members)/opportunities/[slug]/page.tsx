import { notFound } from "next/navigation";
import { memberContent } from "@/lib/content/server";
import { readPublished } from "@/lib/content/store";
import { PublicationBody } from "@/components/content/publication";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await memberContent((db, actor) => readPublished(db, actor, "opportunity", slug));
  if (!item) notFound();
  return <PublicationBody item={item} />;
}
