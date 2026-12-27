import { chatRequest } from "@/lib/chat/server";
export const dynamic = "force-dynamic";
import { mentorOffers } from "@/lib/chat/mentors";
export const GET = (r: Request) => chatRequest(r,"member","mentors-read",async ({db,actor}) => ({offers:await mentorOffers(db,actor,new URL(r.url).searchParams.get("focus"))}));
