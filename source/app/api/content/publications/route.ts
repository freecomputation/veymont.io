import { contentRequest } from "@/lib/content/server";
import { listPublished } from "@/lib/content/store";
export async function GET(request: Request) { return contentRequest(request, "member", "read", ({ db, actor }) => listPublished(db, actor, new URL(request.url).searchParams.get("kind"))); }
