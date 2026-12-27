import { CHAT_CONSENT_VERSION, CHAT_ROOMS, chatText, messageInput, profileInput } from "../chat/validation";
import { mentorProfileInput } from "../chat/mentor-validation";
import type { ChatMessage, ChatProfile, ChatThread, MentorOffer, MentorRequest } from "../chat/types";
import { createWorkspaceDemo } from "./workspace";
export const DEMO_MEMBER="00000000-0000-4000-8000-000000000001", DEMO_MENTOR="00000000-0000-4000-8000-000000000002";
export function createCommunityDemo(){
  const workspace=createWorkspaceDemo();
  const people=new Map<string,ChatProfile>([[DEMO_MEMBER,{display_name:"Demo Member",dm_enabled:true,muted:false,consent_version:CHAT_CONSENT_VERSION}],[DEMO_MENTOR,{display_name:"Demo Mentor",dm_enabled:true,muted:false,consent_version:CHAT_CONSENT_VERSION}]]);
  const rooms:ChatThread[]=CHAT_ROOMS.map((r,i)=>({id:`00000000-0000-4000-9000-00000000000${i+1}`,room_slug:r.slug,peer_id:null,peer_name:null}));
  const direct:{id:string;a:string;b:string}[]=[], blocks=new Set<string>();
  const messages:(ChatMessage&{thread_id:string})[]=[{id:"00000000-0000-4000-7000-000000000001",thread_id:rooms[0].id,author_id:DEMO_MENTOR,display_name:"Demo Mentor",body:"Welcome to this fictional preview. What is one thing you would like to learn or build? Introduce yourself here to try a conversation.",created_at:new Date().toISOString(),removed_at:null}];
  const offers=new Map<string,MentorOffer>([[DEMO_MENTOR,{user_id:DEMO_MENTOR,display_name:"Demo Mentor",focus:"research",headline:"Turning a good question into a clear research note",experience:"Fictional profile for previewing the mentoring experience. In the real club, each member describes their own relevant work and experience.",helps_with:"Narrow a research question, compare source quality and organize a first draft.",capacity:2,active_matches:0,listed:true}]]);
  const matches:MentorRequest[]=[], sent=new Map<string,{id:string}>();
  function isBlocked(a:string,b:string){return blocks.has(`${a}:${b}`)||blocks.has(`${b}:${a}`);}
  function pair(a:string,b:string){if(a===b||!people.get(a)?.dm_enabled||!people.get(b)?.dm_enabled||isBlocked(a,b))throw new Error("Both demo participants must allow private messages and be unblocked.");}
  function open(a:string,b:string){pair(a,b);let d=direct.find((d)=>[d.a,d.b].includes(a)&&[d.a,d.b].includes(b));if(!d){d={id:crypto.randomUUID(),a,b};direct.push(d);}return{id:d.id};}
  async function handle(actor:string,path:string,method="GET",body?:unknown):Promise<unknown>{const u=new URL(path,"http://demo.invalid"),p=u.pathname,data=(body||{}) as Record<string,unknown>;
    if(p.startsWith("/api/workspace/"))return workspace(actor,path,method,body);
    if(p==="/api/chat/threads"){if(method==="POST")return open(actor,String(data.userId));return{actorId:actor,threads:[...rooms,...direct.filter((d)=>[d.a,d.b].includes(actor)&&!isBlocked(d.a,d.b)).map((d)=>({id:d.id,room_slug:null,peer_id:d.a===actor?d.b:d.a,peer_name:people.get(d.a===actor?d.b:d.a)?.display_name||"Former member"}))]};}
    if(p==="/api/chat/settings"){
      if(method==="POST"){const v=profileInput(body);const old=people.get(actor)!;people.set(actor,"displayName" in v?{display_name:v.displayName!,dm_enabled:v.dmEnabled,muted:false,consent_version:CHAT_CONSENT_VERSION}:{...old,dm_enabled:false});return{saved:true};}
      if(method==="DELETE"){people.set(actor,{display_name:"",dm_enabled:false,muted:false,consent_version:null});messages.filter((m)=>m.author_id===actor).forEach((m)=>{m.body="";m.removed_at=new Date().toISOString();});const offer=offers.get(actor);if(offer)offer.listed=false;return{saved:true};}
      return{profile:people.get(actor)||null,blocks:[...blocks].filter((b)=>b.startsWith(`${actor}:`)).map((b)=>{const id=b.split(":")[1];return{user_id:id,display_name:people.get(id)?.display_name||"Former member"};})};
    }
    if(p==="/api/chat/blocks"){const key=`${actor}:${data.userId}`;if(data.active)blocks.add(key);else blocks.delete(key);return{saved:true};}
    if(p==="/api/chat/people")return{people:[...people].filter(([id,v])=>id!==actor&&v.dm_enabled&&!isBlocked(actor,id)&&v.display_name.toLowerCase().includes((u.searchParams.get("q")||"").toLowerCase())).map(([id,v])=>({user_id:id,display_name:v.display_name}))};
    if(p==="/api/chat/messages"){
      if(method==="POST"){const v=messageInput(body);if(!people.get(actor)?.consent_version)throw new Error("Set up your participation preferences first.");const dm=direct.find((d)=>d.id===v.threadId);if(dm)pair(actor,dm.a===actor?dm.b:dm.a);const key=`${actor}:${v.clientId}`;if(sent.has(key))return sent.get(key);const id=crypto.randomUUID();messages.push({id,thread_id:v.threadId,author_id:actor,display_name:people.get(actor)!.display_name,body:v.body,created_at:new Date().toISOString(),removed_at:null});sent.set(key,{id});return{id};}
      if(method==="DELETE"){const m=messages.find((m)=>m.id===data.messageId&&m.author_id===actor);if(m){m.body="";m.removed_at=new Date().toISOString();}return{saved:true};}
      const thread=u.searchParams.get("thread");return{messages:messages.filter((m)=>m.thread_id===thread&&!isBlocked(actor,m.author_id)).slice(-50).map((m)=>({...m,display_name:people.get(m.author_id)?.display_name||"Former member"})),next:null};
    }
    if(p==="/api/chat/reports")return{received:true};
    if(p==="/api/mentors")return{offers:[...offers.values()].filter((o)=>o.user_id!==actor&&o.listed&&people.get(o.user_id)?.dm_enabled&&!isBlocked(actor,o.user_id)&&(!u.searchParams.get("focus")||o.focus===u.searchParams.get("focus"))).map((o)=>({...o,active_matches:matches.filter((m)=>m.mentor_id===o.user_id&&m.status==="accepted").length})).filter((o)=>o.active_matches<o.capacity)};
    if(p==="/api/mentors/profile"){
      if(method==="POST"){if(!people.get(actor)?.dm_enabled)throw new Error("Enable private messages in conversation preferences first.");const v=mentorProfileInput(body);offers.set(actor,{user_id:actor,display_name:people.get(actor)!.display_name,focus:v.focus,headline:v.headline,experience:v.experience,helps_with:v.helpsWith,capacity:v.capacity,listed:true,active_matches:0});return{saved:true};}
      if(method==="DELETE"){const o=offers.get(actor);if(o)o.listed=false;return{saved:true};}return{profile:offers.get(actor)||null};
    }
    if(p==="/api/mentors/requests"){
      if(method==="POST"){const mentor=String(data.mentorId);pair(actor,mentor);if(matches.some((m)=>m.mentor_id===mentor&&m.mentee_id===actor&&["pending","accepted"].includes(m.status)))throw new Error("You already have an open request with this demo mentor.");const id=crypto.randomUUID();matches.push({id,mentor_id:mentor,mentee_id:actor,peer_name:"",goal:chatText(data.goal,10,200),context:chatText(data.context,20,1500),status:"pending",next_step:null,thread_id:null});return{id};}
      if(method==="PATCH"){const m=matches.find((m)=>m.id===data.id&&[m.mentor_id,m.mentee_id].includes(actor));if(!m)throw new Error("Request unavailable.");if(data.action==="accept"){if(actor!==m.mentor_id)throw new Error("Switch to the demo mentor to accept this request.");m.thread_id=open(actor,m.mentee_id).id;m.next_step=chatText(data.nextStep,10,600);m.status="accepted";}else if(data.action==="next-step")m.next_step=chatText(data.nextStep,10,600);else m.status=data.action==="complete"?"completed":data.action==="decline"?"declined":"canceled";return{saved:true};}
      return{actorId:actor,requests:matches.filter((m)=>[m.mentor_id,m.mentee_id].includes(actor)).map((m)=>({...m,peer_name:people.get(m.mentor_id===actor?m.mentee_id:m.mentor_id)?.display_name||"Former member"}))};
    }
    throw new Error("This action is not part of the local preview.");
  }
  return async(actor:string,path:string,method?:string,body?:unknown)=>{
    const result=structuredClone(await handle(actor,path,method,body));
    if(path==="/api/chat/threads"&&(!method||method==="GET")){
      const data=result as {threads:ChatThread[]};
      data.threads=data.threads.map((t)=>({...t,last_activity_at:messages.filter((m)=>m.thread_id===t.id&&!m.removed_at&&!isBlocked(actor,m.author_id)).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0]?.created_at||null}));
    }
    return result;
  };
}
