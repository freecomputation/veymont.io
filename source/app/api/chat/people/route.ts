import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { chatPeople } from "@/lib/chat/store";
export const GET = (r: Request) => chatRequest(r,"member","people-read",async ({db,actor}) => ({people:await chatPeople(db,actor,new URL(r.url).searchParams.get("q"))}));
