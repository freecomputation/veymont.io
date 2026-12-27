import type { SqlClient } from "../database/sql.ts";
import { transaction } from "../database/sql.ts";
import type { Actor } from "../admissions/store.ts";
import { requireContentAccess } from "../content/store.ts";
import { ContentError } from "../content/validation.ts";
import { projectInput, workspaceId, type Project, type ProjectData, type SavedPublication } from "./validation.ts";
const unavailable = () => new ContentError(404,"not_found","This saved item is not available.");
const conflict = () => new ContentError(409,"version_conflict","This project changed in another window. Keep your notes, then reload the saved version before editing again.");
async function audit(db: SqlClient, actor: Actor, action: string, target: string, requestId: string) {
  await db.query("INSERT INTO audit_events(actor_id,action,target_id,request_id) VALUES($1,$2,$3,$4)",[actor.id,action,target,requestId]);
}
async function lock(db: SqlClient, actor: Actor) { await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[`workspace:${actor.id}`]); }
export async function ownProjects(db: SqlClient, actor: Actor): Promise<Project[]> {
  const rows = (await db.query<{id:string;version:number;data:ProjectData;updated_at:Date}>("SELECT id,version,data,updated_at FROM member_projects WHERE user_id=$1 ORDER BY updated_at DESC,id LIMIT 50",[actor.id])).rows;
  return rows.map((r)=>({...r,updated_at:r.updated_at.toISOString()}));
}
export async function saveProject(db: SqlClient, actor: Actor, input: unknown, requestId: string) {
  const v = projectInput(input);
  return transaction(db,async()=>{
    await requireContentAccess(db,actor); await lock(db,actor);
    const current = (await db.query<{version:number;data:ProjectData}>("SELECT version,data FROM member_projects WHERE id=$1 AND user_id=$2 FOR UPDATE",[v.id,actor.id])).rows[0];
    // Retrying a confirmed write is safe, including creation with a client UUID.
    if (current && current.version === v.version + 1 && JSON.stringify(projectInput({...v,data:current.data}).data) === JSON.stringify(v.data)) return {id:v.id,version:current.version};
    if (current ? current.version !== v.version : v.version !== 0) throw conflict();
    if (!current) {
      const count = (await db.query<{count:number}>("SELECT count(*)::int AS count FROM member_projects WHERE user_id=$1",[actor.id])).rows[0].count;
      if (count >= 50) throw new ContentError(409,"workspace_full","Your workspace holds 50 projects. Export and delete one to make room.");
      const inserted = (await db.query("INSERT INTO member_projects(id,user_id,data) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING RETURNING id",[v.id,actor.id,JSON.stringify(v.data)])).rows[0];
      if (!inserted) throw conflict();
    } else await db.query("UPDATE member_projects SET data=$3,version=version+1,updated_at=now() WHERE id=$1 AND user_id=$2",[v.id,actor.id,JSON.stringify(v.data)]);
    await audit(db,actor,"workspace.project_saved",v.id,requestId);
    return {id:v.id,version:v.version+1};
  });
}
export async function deleteProject(db: SqlClient, actor: Actor, id: unknown, requestId: string) {
  const key=workspaceId(id);
  return transaction(db,async()=>{await lock(db,actor);await db.query("DELETE FROM member_projects WHERE id=$1 AND user_id=$2",[key,actor.id]);await audit(db,actor,"workspace.project_deleted",actor.id,requestId);return{saved:true};});
}
const visiblePublication = `SELECT p.id,p.kind,p.slug,r.title,r.summary FROM publications p JOIN publication_revisions r ON r.id=p.published_revision_id AND r.publication_id=p.id WHERE r.status='published' AND r.published_at IS NOT NULL AND (r.expires_at IS NULL OR r.expires_at>now())`;
export async function savedPublications(db: SqlClient, actor: Actor): Promise<SavedPublication[]> {
  await requireContentAccess(db,actor);
  const rows = (await db.query<Omit<SavedPublication,"saved_at"> & {saved_at:Date}>(`SELECT s.publication_id,s.saved_at,v.title,v.summary,v.kind,v.slug FROM member_saved_publications s LEFT JOIN (${visiblePublication}) v ON v.id=s.publication_id WHERE s.user_id=$1 ORDER BY s.saved_at DESC,s.publication_id LIMIT 100`,[actor.id])).rows;
  return rows.map((r)=>({...r,saved_at:r.saved_at.toISOString()}));
}
export async function savePublication(db: SqlClient, actor: Actor, id: unknown, requestId: string) {
  const key=workspaceId(id);
  return transaction(db,async()=>{
    await requireContentAccess(db,actor);await lock(db,actor);
    if (!(await db.query(visiblePublication+" AND p.id=$1",[key])).rows.length) throw unavailable();
    if ((await db.query("SELECT 1 FROM member_saved_publications WHERE user_id=$1 AND publication_id=$2",[actor.id,key])).rows.length) return{saved:true};
    const count=(await db.query<{count:number}>("SELECT count(*)::int AS count FROM member_saved_publications WHERE user_id=$1",[actor.id])).rows[0].count;
    if(count>=100)throw new ContentError(409,"reading_list_full","Your reading list holds 100 items. Remove one to save another.");
    await db.query("INSERT INTO member_saved_publications(user_id,publication_id) VALUES($1,$2)",[actor.id,key]);
    await audit(db,actor,"workspace.publication_saved",key,requestId);return{saved:true};
  });
}
export async function removeSavedPublication(db: SqlClient, actor: Actor, id: unknown, requestId: string) {
  const key=workspaceId(id);
  return transaction(db,async()=>{await lock(db,actor);await db.query("DELETE FROM member_saved_publications WHERE user_id=$1 AND publication_id=$2",[actor.id,key]);await audit(db,actor,"workspace.publication_removed",actor.id,requestId);return{saved:true};});
}
export async function exportWorkspace(db: SqlClient, actor: Actor) {
  return transaction(db,async()=>{await lock(db,actor);return{format:"veymont-workspace-v1",projects:await ownProjects(db,actor),savedPublications:(await db.query("SELECT publication_id,saved_at FROM member_saved_publications WHERE user_id=$1 ORDER BY saved_at DESC,publication_id LIMIT 100",[actor.id])).rows};});
}
export async function eraseWorkspace(db: SqlClient, actor: Actor, requestId: string) {
  return transaction(db,async()=>{await lock(db,actor);await db.query("DELETE FROM member_projects WHERE user_id=$1",[actor.id]);await db.query("DELETE FROM member_saved_publications WHERE user_id=$1",[actor.id]);await audit(db,actor,"workspace.erased",actor.id,requestId);return{saved:true};});
}
