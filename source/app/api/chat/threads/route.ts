import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { listThreads, openDirect } from "@/lib/chat/store";
import { object } from "@/lib/chat/validation";
export const GET = (r: Request) => chatRequest(r,"member","threads-read",async ({db,actor}) => ({threads:await listThreads(db,actor),actorId:actor.id}));
export const POST = (r: Request) => chatRequest(r,"member","open-direct",({db,actor,body,requestId}) => openDirect(db,actor,object(body,["userId"]).userId,requestId));
