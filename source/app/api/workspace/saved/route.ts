import { contentRequest, inputObject } from "@/lib/content/server";
import { savedPublications, savePublication, removeSavedPublication } from "@/lib/workspace/store";
export const dynamic = "force-dynamic";
export const GET = (r: Request) => contentRequest(r,"member","saved-read",async ({db,actor})=>({items:await savedPublications(db,actor)}));
export const POST = (r: Request) => contentRequest(r,"member","saved-add",({db,actor,body,requestId})=>savePublication(db,actor,inputObject(body,["publicationId"]).publicationId,requestId));
export const DELETE = (r: Request) => contentRequest(r,"privacy","saved-remove",({db,actor,body,requestId})=>removeSavedPublication(db,actor,inputObject(body,["publicationId"]).publicationId,requestId));
