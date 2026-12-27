import { contentRequest, inputObject } from "@/lib/content/server";
import { ContentError } from "@/lib/content/validation";
import { exportWorkspace, eraseWorkspace } from "@/lib/workspace/store";
export const dynamic = "force-dynamic";
export const GET = (r: Request) => contentRequest(r,"privacy","workspace-export",({db,actor})=>exportWorkspace(db,actor));
export const DELETE = (r: Request) => contentRequest(r,"privacy","workspace-erase",({db,actor,body,requestId})=>{
  if(inputObject(body,["confirmed"]).confirmed!==true)throw new ContentError(400,"confirmation_required","Confirm that you want to erase your workspace.");
  return eraseWorkspace(db,actor,requestId);
});
