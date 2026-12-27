import { contentRequest, inputObject } from "@/lib/content/server";
import { ownProjects, saveProject, deleteProject } from "@/lib/workspace/store";
export const dynamic = "force-dynamic";
export const GET = (r: Request) => contentRequest(r,"privacy","workspace-read",async ({db,actor})=>({projects:await ownProjects(db,actor)}));
export const POST = (r: Request) => contentRequest(r,"member","workspace-save",({db,actor,body,requestId})=>saveProject(db,actor,body,requestId));
export const DELETE = (r: Request) => contentRequest(r,"privacy","workspace-delete",({db,actor,body,requestId})=>deleteProject(db,actor,inputObject(body,["id"]).id,requestId));
