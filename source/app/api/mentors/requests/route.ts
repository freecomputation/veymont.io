import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { mentorInbox, requestMentor, mentorTransition } from "@/lib/chat/mentors";
export const GET = (r: Request) => chatRequest(r,"member","mentor-inbox",async ({db,actor}) => ({requests:await mentorInbox(db,actor),actorId:actor.id}));
export const POST = (r: Request) => chatRequest(r,"member","mentor-request",({db,actor,body,requestId}) => requestMentor(db,actor,body,requestId));
export const PATCH = (r: Request) => chatRequest(r,"member","mentor-transition",({db,actor,body,requestId}) => mentorTransition(db,actor,body,requestId));
