import { contentRequest } from "@/lib/content/server";
import { listReports } from "@/lib/content/store";
export async function GET(request: Request) { return contentRequest(request, "admin", "moderation", ({ db, actor }) => listReports(db, actor)); }
