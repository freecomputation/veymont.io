import { ContentError } from "../content/validation.ts";
export type ProjectData = { title: string; outcome: string; nextStep: string; targetDate: string | null; status: "active" | "paused" | "completed"; tasks: { id: string; title: string; done: boolean }[]; reflection: string };
export type Project = { id: string; version: number; data: ProjectData; updated_at: string };
export type SavedPublication = { publication_id: string; title: string | null; summary: string | null; kind: string | null; slug: string | null; saved_at: string };
const invalid = () => new ContentError(400,"invalid_input","Review the project fields and their length limits.");
export function workspaceObject(value: unknown, fields: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => !fields.includes(key))) throw invalid();
  return value as Record<string, unknown>;
}
export function workspaceId(value: unknown) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw invalid();
  return value.toLowerCase();
}
function text(value: unknown, min: number, max: number) {
  if (typeof value !== "string") throw invalid();
  const clean = value.normalize("NFC").trim();
  if (clean.length < min || clean.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(clean)) throw invalid();
  return clean;
}
export function projectData(value: unknown): ProjectData {
  const o = workspaceObject(value,["title","outcome","nextStep","targetDate","status","tasks","reflection"]);
  if (!["active","paused","completed"].includes(String(o.status)) || !Array.isArray(o.tasks) || o.tasks.length > 12) throw invalid();
  const targetDate = o.targetDate === null ? null : text(o.targetDate,10,10);
  if (targetDate !== null && (!/^20\d{2}-\d{2}-\d{2}$/.test(targetDate) || !Number.isFinite(Date.parse(targetDate)) || new Date(targetDate).toISOString().slice(0,10) !== targetDate)) throw invalid();
  const tasks = o.tasks.map((v) => { const t = workspaceObject(v,["id","title","done"]); if (typeof t.done !== "boolean") throw invalid(); return {id:workspaceId(t.id), title:text(t.title,1,180), done:t.done}; });
  if (new Set(tasks.map((t)=>t.id)).size !== tasks.length) throw invalid();
  return {title:text(o.title,3,120),outcome:text(o.outcome,10,600),nextStep:text(o.nextStep,0,300),targetDate,status:o.status as ProjectData["status"],tasks,reflection:text(o.reflection,0,1500)};
}
export function projectInput(value: unknown) {
  const o = workspaceObject(value,["id","version","data"]);
  if (!Number.isSafeInteger(o.version) || Number(o.version) < 0 || Number(o.version) > 2147483646) throw invalid();
  return {id:workspaceId(o.id),version:Number(o.version),data:projectData(o.data)};
}
export const PROJECT_TEMPLATES = [
  {key:"learn",label:"Learn a skill",description:"Turn curiosity into practice.",title:"Build confidence in a new skill",outcome:"Use this skill to complete one small, useful piece of work.",tasks:["Choose one specific skill and a reliable starting resource","Practice it on a small example","Ask someone for feedback","Record what worked and what to try next"]},
  {key:"research",label:"Explore a question",description:"Build a view you can explain.",title:"Work through a research question",outcome:"Write a clear note that separates evidence, assumptions and open questions.",tasks:["Write the question in one sentence","Compare at least two primary sources","Find evidence that challenges my initial view","Prepare a short note and discuss it with a member"]},
  {key:"build",label:"Make something",description:"Give an idea a useful first version.",title:"Bring a small idea to life",outcome:"Finish a first version that one person can try and give feedback on.",tasks:["Describe who this helps and the problem it solves","Choose the smallest useful first version","Build or draft that version","Ask someone to try it and choose one improvement"]},
] as const;
export function templateProject(key: string): ProjectData {
  const t = PROJECT_TEMPLATES.find((t)=>t.key===key) || PROJECT_TEMPLATES[0];
  return {title:t.title,outcome:t.outcome,nextStep:t.tasks[0],targetDate:null,status:"active",tasks:t.tasks.map((title)=>({id:crypto.randomUUID(),title,done:false})),reflection:""};
}
