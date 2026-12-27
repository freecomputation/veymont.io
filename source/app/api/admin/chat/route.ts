import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { chatReports, moderateChat } from "@/lib/chat/store";
import { object } from "@/lib/chat/validation";
export const GET = (r: Request) => chatRequest(r,"admin","reports-read",async ({db,actor}) => ({reports:await chatReports(db,actor)}));
export const POST = (r: Request) => chatRequest(r,"admin","moderate",({db,actor,body,requestId}) => { const p=object(body,["reportId","action","resolution"]); return moderateChat(db,actor,p.reportId,p.action,p.resolution,requestId); });
