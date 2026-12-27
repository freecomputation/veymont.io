import Link from 'next/link';
import {pageOffset} from '@/lib/institution/pagination';
import {notFound} from 'next/navigation';
import {entity,entityCatalogue} from '@/lib/institution/entities';
import {InstitutionShell,ResourceCards} from './shell';
import {resources} from '@/lib/institution/repository';
import {CitationTools,SaveToDesk} from './actions';
import type {Params} from './research-pages';

export async function EntityCatalogue({p}:{p:Params}){
 const all=await entityCatalogue(),q=(p.q||'').trim().toLowerCase(),kind=p.kind||'all';
 const matches=all.filter(x=>(kind==='all'||x.kind===kind)&&(!q||x.title.toLowerCase().includes(q))&&(p.named!=='1'||x.properName===true));
 const offset=pageOffset(p.offset,matches.length,48);
 const href=(n:number)=>'/encyclopedia?'+new URLSearchParams({q:p.q||'',kind,named:p.named||'',offset:String(n)});
 return <InstitutionShell title="People, places & events." intro="Follow the biblical passage register, family relationships, and events in an attributed research index.">
  <form className="catalogue-filter"><label>Name or event<input name="q" defaultValue={p.q||''}/></label><label>Type<select name="kind" defaultValue={kind}><option value="all">People, events and groups</option><option value="person">People</option><option value="event">Events</option><option value="group">Groups and tribes</option></select></label><label className="check-line"><input type="checkbox" name="named" value="1" defaultChecked={p.named==='1'}/>Proper-name records only</label><button className="school-button">Find records</button></form>
  <p>{matches.length.toLocaleString()} matching source records. Same-name individuals keep distinct identities. <Link href="/atlas">Explore the place encyclopedia and atlas</Link></p>
  <details className="research-help"><summary>How to use this source index</summary><p>Theographic supplies the person, group and event associations. Its work-in-progress flags, ambiguous identities and proposed dates remain visible. A recorded association may depend on narrative context or a pronoun. It is not a claim that a name is printed in every associated verse.</p><a href="/research/entities/README.md">Attribution, method and CC BY-SA 4.0 reuse terms</a></details>
  <div className="resource-grid">{matches.slice(offset,offset+48).map(x=><article key={x.id} className="resource-card"><span className="claim-tag">Source index · {x.kind}</span><h2><Link href={x.url}>{x.title}</Link></h2><p>{x.referenceCount} passage associations{x.ambiguous?' · identity flagged ambiguous by source':''}</p><small>{x.id} · source status: {x.sourceStatus}</small></article>)}</div>
  {!matches.length&&<p>No records match. Try a shorter name or remove the type filter.</p>}
  <nav className="results-pagination">{offset>0&&<Link href={href(Math.max(0,offset-48))}>Previous</Link>}{offset+48<matches.length&&<Link href={href(offset+48)}>Next</Link>}</nav>
  <section><h2>Contextual articles</h2><ResourceCards records={(await resources()).filter(r=>['person','place','event','doctrine'].includes(r.kind)&&(!q||r.title.toLowerCase().includes(q)))}/></section>
 </InstitutionShell>;
}
export async function EntityPage({id,kind}:{id:string;kind:string}){
 const r=await entity(id);if(!r||r.kind!==kind)notFound();const groups=[...new Set(r.relationships.map(x=>x.relation))];
 return <InstitutionShell title={r.title} kicker={'ENCYCLOPEDIA · '+r.kind.toUpperCase()} intro={r.alternativeNames?'Also named in source: '+r.alternativeNames:undefined}>
  <p className="claim-tag">Imported Reference Assertion · Theographic source index</p>
  <p>Source status: <strong>{r.sourceStatus}</strong>. {r.ambiguous?'The source flags this identity as ambiguous. ':''}Associations below are source assertions awaiting independent review.</p>
  <SaveToDesk title={r.title} target={r.url} references={r.references.slice(0,80).map(v=>v.reference)}/><CitationTools id={'entity:'+r.id}/>
  {groups.map(label=><section key={label}><h2>{label}</h2><div className="word-links">{r.relationships.filter(x=>x.relation===label).map((x,i)=><Link key={x.id+i} href={x.url}>{x.title}</Link>)}</div></section>)}
  {Object.keys(r.sourceDates).length>0&&<details className="research-help"><summary>Source chronological model · unverified reconstruction</summary><p>These are the dataset’s proposed date values, retained for inspection. They have not been adopted as historical dates by Veymont. Negative years are source-encoded years before the common era; year conventions and assumptions require review.</p>{Object.entries(r.sourceDates).map(([k,v])=><p key={k}>{k}: {v}</p>)}<Link href="/atlas/chronology">View separately documented historical anchors</Link></details>}
  <section><h2>Passage register · {r.references.length}</h2><div className="word-links">{r.references.map(v=><Link key={v.id} href={v.url}>{v.reference}</Link>)}</div></section>
  <p><a href={r.source}>Original dataset</a> · source record {r.sourceId} · <a href="/research/entities/README.md">CC BY-SA 4.0, transformation and review policy</a></p><Link href="/encyclopedia">Return to the encyclopedia</Link>
 </InstitutionShell>;
}
