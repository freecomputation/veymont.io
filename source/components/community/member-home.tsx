import Link from "next/link";
import type { ReactNode } from "react";
import { MarketWidgets } from "@/components/markets/market-widgets";
export function MemberHomeIntro({onNavigate,children}:{onNavigate?:(tab:"chat"|"mentors")=>void;children?:ReactNode}){
  const actions=[{tab:"mentors" as const,href:"/mentors",number:"01",title:"Make a little progress.",body:"Bring a question or a goal to someone who has been there. Find a mentor—or be one.",link:"Explore mentorship"},{tab:"chat" as const,href:"/chat",number:"02",title:"Find your people.",body:"Tell the lounge what you’re working on. A useful conversation can start with one honest question.",link:"Join a conversation"}];
  return <><div className="member-welcome"><p className="eyebrow">Your place in Veymont</p><h1>A good place to<br/>move forward.</h1><p className="lead">People to learn from. Ideas to work through. A community you can contribute to.</p></div>{children}<div className="home-actions">{actions.map((a)=><article className="home-action" key={a.tab}><span className="number">{a.number} / {a.tab==="chat"?"CONNECTION":"PROGRESS"}</span><h2>{a.title}</h2><p>{a.body}</p>{onNavigate?<button className="text-link" onClick={()=>onNavigate(a.tab)}>{a.link}</button>:<Link className="text-link" href={a.href}>{a.link}</Link>}</article>)}</div><MarketWidgets/></>;
}
