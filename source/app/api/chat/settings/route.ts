import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { ownChatSettings, saveChatProfile, eraseOwnChat } from "@/lib/chat/store";
import { object, ChatError } from "@/lib/chat/validation";
export const GET = (r: Request) => chatRequest(r,"privacy","settings-read",({db,actor}) => ownChatSettings(db,actor));
export const POST = (r: Request) => chatRequest(r,"privacy","settings-save",({db,actor,body,requestId}) => saveChatProfile(db,actor,body,requestId));
export const DELETE = (r: Request) => chatRequest(r,"privacy","erase-history",({db,actor,body,requestId}) => { if(object(body,["confirm"]).confirm!=="erase-chat") throw new ChatError(400,"confirmation_required","Confirm erasing your chat history."); return eraseOwnChat(db,actor,requestId); });
