import { projectInput, type Project, type SavedPublication } from "../workspace/validation.ts";
export const DEMO_PUBLICATIONS:SavedPublication[] = [
  {publication_id:"00000000-0000-4000-6000-000000000001",title:"Sample: Ask a question people can help with",summary:"Describe your goal, what you have already tried, and the specific part where another perspective would help.",kind:"briefing",slug:"sample-useful-question",saved_at:"2026-09-12T00:00:00.000Z"},
  {publication_id:"00000000-0000-4000-6000-000000000002",title:"Sample: Give an idea a fair test",summary:"Write down what would change your mind. Compare primary sources, record uncertainty, and invite someone to challenge your first conclusion.",kind:"briefing",slug:"sample-test-an-idea",saved_at:"2026-09-12T00:00:00.000Z"},
  {publication_id:"00000000-0000-4000-6000-000000000003",title:"Sample: Find a second reader for a first draft",summary:"A fictional collaboration listing for testing the reading list. No member, application, deadline or offer exists behind this example.",kind:"opportunity",slug:"sample-second-reader",saved_at:"2026-09-12T00:00:00.000Z"},
];
export function createWorkspaceDemo(){
  const owners=new Map<string,{projects:Project[];saved:SavedPublication[]}>();
  return async(actor:string,path:string,method="GET",body?:unknown)=>{
    if(!owners.has(actor))owners.set(actor,{projects:[],saved:[]});
    const own=owners.get(actor)!,p=new URL(path,"http://demo.invalid").pathname,b=(body||{}) as Record<string,unknown>;
    if(p==="/api/workspace/projects"){
      if(method==="GET")return{projects:[...own.projects].sort((a,b)=>b.updated_at.localeCompare(a.updated_at))};
      if(method==="DELETE"){own.projects=own.projects.filter((p)=>p.id!==b.id);return{saved:true};}
      const v=projectInput(body),current=own.projects.find((p)=>p.id===v.id);
      if(current&&current.version===v.version+1&&JSON.stringify(current.data)===JSON.stringify(v.data))return{id:v.id,version:current.version};
      if(current?current.version!==v.version:v.version!==0)throw new Error("This project changed. Keep your notes, then reload the saved version.");
      if(!current&&own.projects.length>=50)throw new Error("Your workspace holds 50 projects.");
      const saved={id:v.id,version:v.version+1,data:v.data,updated_at:new Date().toISOString()};
      own.projects=[saved,...own.projects.filter((p)=>p.id!==v.id)];return{id:v.id,version:saved.version};
    }
    if(p==="/api/workspace/saved"){
      if(method==="GET")return{items:own.saved};
      if(method==="DELETE"){own.saved=own.saved.filter((p)=>p.publication_id!==b.publicationId);return{saved:true};}
      const item=DEMO_PUBLICATIONS.find((i)=>i.publication_id===b.publicationId);if(!item)throw new Error("Publication unavailable.");
      if(!own.saved.some((i)=>i.publication_id===item.publication_id))own.saved.unshift({...item,saved_at:new Date().toISOString()});return{saved:true};
    }
    if(p==="/api/workspace/privacy"){
      if(method==="DELETE"){if(b.confirmed!==true)throw new Error("Confirm erasure.");own.projects=[];own.saved=[];return{saved:true};}
      return{format:"veymont-workspace-v1",projects:own.projects,savedPublications:own.saved.map((i)=>({publication_id:i.publication_id,saved_at:i.saved_at}))};
    }
    throw new Error("Unknown workspace action.");
  };
}
