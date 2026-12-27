import { contentRequest, inputObject } from "@/lib/content/server";
import { resolveReport } from "@/lib/content/store";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) { const { id } = await context.params; return contentRequest(request, "admin", "moderation", ({ db, actor, body, requestId }) => { const data = inputObject(body, ["resolution", "hide"]); return resolveReport(db, actor, id, data.resolution, data.hide, requestId); }); }
