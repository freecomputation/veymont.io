import { contentRequest } from "@/lib/content/server";
import { readPublished, contentRateLimit } from "@/lib/content/store";
export async function GET(request: Request) {
  // Authorize through the same route boundary, then transform only its successful
  // response. No storage URL, draft identifier or arbitrary path is accepted.
  const response = await contentRequest(request, "member", "download", async ({ db, actor }) => {
    await contentRateLimit(db, actor, "download", 30);
    const url = new URL(request.url), item = await readPublished(db, actor, url.searchParams.get("kind"), url.searchParams.get("slug"));
    const facts = item.kind === "opportunity" ? `\nCategory: ${item.data.category}\nEligibility: ${item.data.eligibility}\nLocation: ${item.data.location}\nCompensation: ${item.data.compensation}\nDeadline: ${item.data.deadline || "Not specified"}\nReview by: ${item.data.expiresOn} UTC\n` : "";
    return { slug: item.slug, version: item.version, text: `${item.title}\nBy ${item.data.byline}\nPublished ${item.published_at.toISOString()} · Revision ${item.version}\n\n${item.summary}\n${facts}\n${item.data.body}\n\nDisclosure: ${item.data.disclosure}\n\nSources\n${item.data.sources.map((source) => `${source.title}: ${source.url}`).join("\n")}\n` };
  });
  if (!response.ok) return response;
  const data = await response.json();
  return new Response(data.text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${data.slug}-v${data.version}.txt"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" } });
}
