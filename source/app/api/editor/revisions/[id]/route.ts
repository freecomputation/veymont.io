import { contentRequest, inputObject } from "@/lib/content/server";
import { transitionRevision } from "@/lib/content/store";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) { const { id } = await context.params; return contentRequest(request, "staff", "editor", ({ db, actor, body, requestId }) => { const data = inputObject(body, ["action"]); return transitionRevision(db, actor, id, data.action, requestId); }); }
