import { contentRequest, inputObject } from "@/lib/content/server";
import { listDrafts, saveRevision } from "@/lib/content/store";
export async function GET(request: Request) { return contentRequest(request, "staff", "editor", ({ db, actor }) => listDrafts(db, actor)); }
export async function POST(request: Request) { return contentRequest(request, "staff", "editor", ({ db, actor, body, requestId }) => { const data = inputObject(body, ["publicationId", "kind", "slug", "revision"]); return saveRevision(db, actor, { publicationId: data.publicationId, kind: data.kind, slug: data.slug, revision: data.revision }, requestId); }); }
