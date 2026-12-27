import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { listMessages, sendMessage, removeOwnMessage } from "@/lib/chat/store";
import { object, messageCursor } from "@/lib/chat/validation";
export const GET = (r: Request) => chatRequest(r,"member","messages-read",({db,actor}) => { const p=new URL(r.url).searchParams; return listMessages(db,actor,p.get("thread"),messageCursor(p.get("beforeAt"),p.get("beforeId"))); });
export const POST = (r: Request) => chatRequest(r,"member","send",({db,actor,body,requestId}) => sendMessage(db,actor,body,requestId));
export const DELETE = (r: Request) => chatRequest(r,"privacy","erase-message",({db,actor,body,requestId}) => removeOwnMessage(db,actor,object(body,["messageId"]).messageId,requestId));
