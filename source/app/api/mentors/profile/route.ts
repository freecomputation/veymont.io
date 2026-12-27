import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { ownMentorProfile, saveMentorProfile, hideMentorProfile } from "@/lib/chat/mentors";
import { object } from "@/lib/chat/validation";
export const GET = (r: Request) => chatRequest(r,"privacy","mentor-profile-read",async ({db,actor}) => ({profile:await ownMentorProfile(db,actor)}));
export const POST = (r: Request) => chatRequest(r,"member","mentor-offer",({db,actor,body,requestId}) => saveMentorProfile(db,actor,body,requestId));
export const DELETE = (r: Request) => chatRequest(r,"privacy","mentor-hide",({db,actor,body,requestId}) => { object(body,[]); return hideMentorProfile(db,actor,requestId); });
