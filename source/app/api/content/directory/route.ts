import { contentRequest } from "@/lib/content/server";
import { directory } from "@/lib/content/store";
export async function GET(request: Request) { return contentRequest(request, "member", "directory", ({ db, actor }) => directory(db, actor, new URL(request.url).searchParams.get("q"))); }
