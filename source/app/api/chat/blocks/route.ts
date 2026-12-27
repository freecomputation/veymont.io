import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { setBlock } from "@/lib/chat/store";
import { object, ChatError } from "@/lib/chat/validation";
export const POST = (r: Request) => chatRequest(r,"privacy","block",({db,actor,body,requestId}) => { const p=object(body,["userId","active"]); if(typeof p.active!=="boolean") throw new ChatError(400,"invalid_input","Choose a block action."); return setBlock(db,actor,p.userId,p.active,requestId); });
