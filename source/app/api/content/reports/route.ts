import { contentRequest } from "@/lib/content/server";
import { submitReport } from "@/lib/content/store";
export async function POST(request: Request) { return contentRequest(request, "member", "report", ({ db, actor, body, requestId }) => submitReport(db, actor, body, requestId)); }
