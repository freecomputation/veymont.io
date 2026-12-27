import { ChatWorkspace } from "@/components/community/chat-workspace";
import { chatId } from "@/lib/chat/validation";
export default async function Page({searchParams}:{searchParams:Promise<{thread?:string}>}) { const {thread}=await searchParams;let initialThread:string|undefined;try{if(thread)initialThread=chatId(thread);}catch{}return <ChatWorkspace initialThread={initialThread}/>; }
