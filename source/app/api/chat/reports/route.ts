import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { reportMessage } from "@/lib/chat/store";
export const POST = (r: Request) => chatRequest(r,"member","report",({db,actor,body,requestId}) => reportMessage(db,actor,body,requestId));
