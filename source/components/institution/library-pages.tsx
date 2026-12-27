import Link from 'next/link';
import {pageOffset} from '@/lib/institution/pagination';
import {notFound} from 'next/navigation';
import {libraryCatalogue,libraryText} from '@/lib/institution/library';
import {InstitutionShell} from './shell';
import {CitationTools,SaveToDesk,PrintButton} from './actions';
import type {Params} from './research-pages';

export async function LibraryPage({p}:{p:Params}){
 const all=await libraryCatalogue(),q=(p.q||'').trim().toLowerCase(),subject=p.subject||'';
 const records=all.filter(r=>(!q||[r.title,r.author,...r.subjects].join(' ').toLowerCase().includes(q))&&(!subject||r.subjects.some(s=>s.toLowerCase().includes(subject.toLowerCase()))));
 const limit=36,offset=pageOffset(p.offset,records.length,limit);
 const href=(n:number)=>'/library?catalogue=1&'+new URLSearchParams({q:p.q||'',subject,offset:String(n)});
 return <InstitutionShell title="Historical books" intro={`${all.length} complete historical works, with retained source texts, stable paragraph references, and individual rights records.`}>
  <form className="catalogue-filter"><input type="hidden" name="catalogue" value="1"/><label>Title, author or subject<input name="q" defaultValue={p.q||''}/></label><label>Collection<select name="subject" defaultValue={subject}><option value="">All subjects</option>{['Bible','Theology','Baptists','Church history','Missionaries','Sermons'].map(s=><option key={s}>{s}</option>)}</select></label><button className="school-button">Find books</button></form>
  <p>{records.length} works match. Every imported work is labelled <strong>Archived for Research</strong>; inclusion is not a recommendation or endorsement of its theology.</p>
  <div className="resource-grid">{records.slice(offset,offset+limit).map(r=><article className="resource-card" key={r.id}><span className="claim-tag">{r.label}</span><h2><Link href={r.url}>{r.title}</Link></h2><p>{r.author}</p><p>{r.subjects.slice(0,3).join(' · ')}</p><small>{r.paragraphs.toLocaleString()} digital paragraphs · U.S. public-domain source</small></article>)}</div>
  {!records.length&&<p>No catalogued work matches. Try an author’s surname or a broader subject.</p>}
  <nav className="results-pagination">{offset>0&&<Link href={href(Math.max(0,offset-limit))}>Previous</Link>}{offset+limit<records.length&&<Link href={href(offset+limit)}>Next</Link>}</nav>
  <p><Link href="/collections">Primary-source collections and facsimiles</Link> · <Link href="/standards#rights">Rights and archival policy</Link> · <a href="/research/library/manifest.json">Collection provenance</a></p>
 </InstitutionShell>;
}

export async function LibraryReader({id,p}:{id:string;p:Params}){
 const data=await libraryText(id,{offset:p.offset,q:p.q,paragraph:p.paragraph});if(!data)notFound();const r=data.record,q=(p.q||'').trim(),offset=data.offset,shown=data.paragraphs,href=(n:number)=>r.url+'?'+new URLSearchParams({q,offset:String(n)});
 return <InstitutionShell title={r.title} kicker="LIBRARY · ARCHIVED FOR RESEARCH" intro={r.author}>
  <div className="form-actions"><SaveToDesk title={r.title} target={r.url}/><CitationTools id={'library:'+r.id}/><PrintButton/></div>
  <details className="research-help"><summary>Source, edition, rights and citation</summary><p>{r.edition}</p><p><a href={r.catalogueUrl}>Project Gutenberg catalogue and rights record</a> · <a href={r.sourceUrl}>Original complete transcription</a></p><p>{r.rights} Checked {r.retrieved}. The complete source licence is retained in the transcription. The school hosts this text only for requests identified by the hosting platform as originating in the United States. Other readers can inspect the catalogue and consult the original provider’s terms.</p><p>Paragraph identifiers refer to this exact digital transcription, not printed page numbers. The text is preserved as supplied; errors or historic views are not silently rewritten. Archiving does not imply agreement.</p></details>
  {!data.permitted?<div className="school-notice"><h2>Source text available through the original provider</h2><p>The imported text is cleared for U.S. hosting. This request has not been identified as eligible for that copy. <a href={r.catalogueUrl}>Open the original catalogue and its access terms.</a></p></div>:<>
   <form className="catalogue-filter"><label>Search inside this work<input name="q" defaultValue={q} maxLength={200}/></label><button className="school-button">Search text</button><Link href={r.url}>Read from the beginning</Link></form>
   <p>{q?`${data.total} matching paragraphs`:`${data.total.toLocaleString()} source paragraphs`} · {shown.length?offset+1:0}–{Math.min(offset+40,data.total)}</p>
   <article className="source-reader">{shown.map(x=><section key={x.id} id={x.id}><div className="section-line"><a href={r.url+'?paragraph='+x.id+'#'+x.id}>{x.id}</a><CitationTools id={'library:'+r.id} anchor={x.id}/></div><p className="source-paragraph">{x.text}</p></section>)}</article>
   {!shown.length&&<p>No source paragraphs match this search or position.</p>}
   <nav className="results-pagination">{offset>0&&<Link href={href(Math.max(0,offset-40))}>Previous paragraphs</Link>}{offset+40<data.total&&<Link href={href(offset+40)}>Next paragraphs</Link>}</nav>
  </>}
  <Link href="/library?catalogue=1">Return to the catalogue</Link>
 </InstitutionShell>;
}
