import { contentRequest, inputObject } from "@/lib/content/server";
import { ownProfile, saveProfile } from "@/lib/content/store";
export async function GET(request: Request) { return contentRequest(request, "privacy", "profile", ({ db, actor }) => ownProfile(db, actor)); }
export async function POST(request: Request) { return contentRequest(request, "privacy", "profile", ({ db, actor, body, requestId }) => saveProfile(db, actor, body, requestId)); }
export async function DELETE(request: Request) { return contentRequest(request, "privacy", "profile", ({ db, actor, body, requestId }) => { inputObject(body, []); return saveProfile(db, actor, null, requestId, true); }); }
