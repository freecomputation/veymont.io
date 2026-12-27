import Link from 'next/link';
import {notFound} from 'next/navigation';
import {audioReadings} from '@/lib/institution/audio';
import {researchCountry} from '@/lib/institution/territory';
import {books,verses} from '@/lib/institution/scripture';
import {resources} from '@/lib/institution/repository';
import {InstitutionShell,ResourceCards} from './shell';
import {SaveToDesk,CitationTools} from './actions';
import type {Params} from './research-pages';
export async function AudioCatalogue({p}:{p:Params}){
 const all=await audioReadings(),q=(p.q||'').toLowerCase(),records=all.filter(r=>(!p.book||r.book===p.book)&&(!q||(r.title+' '+r.reader).toLowerCase().includes(q))),lectures=await resources('lecture');
 return <InstitutionShell title="Lectures & audio archive." intro="Listen to the complete KJV recording collection and explore published lectures with their source records.">
  <form className="catalogue-filter"><label>Find a recording<input name="q" defaultValue={p.q||''}/></label><label>Book<select name="book" defaultValue={p.book||''}><option value="">All 66 books</option>{books.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label><button className="school-button">Find recordings</button></form>
  <p>{records.length} recordings · Michael Armenta’s 2020 LibriVox reading. Chapter associations follow the provider’s labels; overlapping labels remain documented.</p>
  <div className="resource-grid">{records.map(r=><article key={r.id} className="resource-card"><span className="claim-tag">KJV reading · source recording</span><h2><Link href={r.url}>{r.title.replace('Phillipians','Philippians')}</Link></h2><p>{Math.round(r.duration/60)} minutes · {r.reader}</p><Link href={r.url}>Open recording and passage links</Link></article>)}</div>
  {!records.length&&<p>No recording matches these filters.</p>}
  <section><h2>Source lectures and talks</h2>{lectures.length?<ResourceCards records={lectures}/>:<p>No faculty recording has been released to this archive yet. The <a href="/courses">guided courses</a> remain available for study.</p>}</section>
  <p><a href="/research/audio/manifest.json">Source labels and coverage audit</a> · <a href="https://librivox.org/bible-complete-king-james-version/">LibriVox catalogue</a></p>
 </InstitutionShell>;
}
export async function RecordingPage({id,p}:{id:string;p:Params}){
 const r=(await audioReadings()).find(r=>r.url.endsWith('/'+id));if(!r)notFound();const country=await researchCountry(),q=(p.q||'').trim().toLowerCase();
 const companions=verses.filter(v=>v.book===r.book&&v.chapter>=r.firstChapter&&v.chapter<=r.lastChapter&&q&&v.text.toLowerCase().includes(q));
 return <InstitutionShell title={r.title.replace('Phillipians','Philippians')} kicker="AUDIO ARCHIVE · LIBRIVOX KJV" intro={`${r.reader} · ${r.year} · ${Math.round(r.duration/60)} minutes`}>
  <section className="recording-listening" aria-labelledby="recording-listen-heading">
   <h2 id="recording-listen-heading">Listen to this recording</h2>
   {country==='US'&&<audio controls preload="none" src={r.audioUrl} aria-label={r.title}/>}
   <a className={'school-button'+(country==='US'?' outline':'')} href={r.audioUrl} target="_blank" rel="noopener noreferrer">Listen at Internet Archive</a>
   <p className="recording-listen-help">Opens this exact recording in a new tab. Use the audio player there to start listening.</p>
   {country!=='US'&&<p className="recording-region-note">{country==='XX'?'We could not confirm a playback region for this request.':'Playback here is not enabled for this region.'} The source link remains available; the provider’s access terms apply.</p>}
  </section>
  <SaveToDesk title={r.title} target={r.url} references={[r.bookName+' '+r.firstChapter+':1']}/><CitationTools id={'audio:'+r.id}/>
  <p><a href={r.source}>Full collection at Internet Archive</a> · <a href={r.catalogueUrl}>LibriVox catalogue</a></p>
  <details className="research-help"><summary>Edition, source labels and rights</summary><p>{r.rights}</p><p>Source label: {r.title}. {r.transcriptStatus} The source catalogue describes a 1769 Oxford KJV text; The school has not independently collated every spoken word against that edition.</p></details>
  <details><summary>Playback eligibility details</summary><p>The embedded player requires a confirmed eligible region from the hosting service. <a href="/api/health/rights" target="_blank" rel="noopener noreferrer">View redacted playback diagnostics</a>. The diagnostic reports whether region metadata reached Veymont, without exposing your address or country.</p></details><h2>Passage companion</h2><p>Use these chapter links alongside the recording. The hosted text is a reading companion, not a word-timed or independently verified audio transcript.</p>
  <div className="word-links">{Array.from({length:r.lastChapter-r.firstChapter+1},(_,i)=>r.firstChapter+i).map(c=><Link href={`/scripture/index?book=${r.book}&chapter=${c}`} key={c}>{r.bookName} {c}</Link>)}</div>
  {country!=='GB'&&<><form className="catalogue-filter"><label>Find a phrase in the passage companion<input name="q" defaultValue={p.q||''} maxLength={120}/></label><button className="school-button">Find passage</button></form>{q&&<><p>{companions.length} companion verses match. Search results do not assert a timestamp in the audio.</p><div className="verse-results">{companions.slice(0,80).map(v=><article key={v.id}><Link href={v.url}>{v.reference}</Link><p>{v.text}</p></article>)}</div></>}</>}
  <Link href={'/lectures?book='+r.book}>More readings in {r.bookName}</Link>
 </InstitutionShell>;
}
