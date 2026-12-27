// Adapt the separate Scripture Desk without changing its existing browser storage keys.
export function buildDesk(source,header,footer,standalone,books,red,stylesheet,meta){
 const origin=standalone?'https://veymont.io':'';
 const chrome=html=>html.replaceAll('href="/desk-tools"','href="#home"').replaceAll('href="/','href="'+origin+'/').replaceAll('src="/','src="'+origin+'/');
 const style=`
 body:not(.dark){--paper:#f7efdc;--surface:#fffdf6;--ink:#30231a;--green:#52281b;--accent:#722c21;--line:#c9b48e;background:var(--paper) url('${origin}/grain.png')}
 body{font:18px/1.6 Georgia,serif}
 .page h1{font:700 clamp(2.4rem,6vw,3.7rem)/1.1 Veymont,Georgia,serif;letter-spacing:-.02em;color:var(--ink)}
 .wrap{max-width:1170px;width:88%;padding:0 0 54px;margin:0 auto}
 .page h2,.page h3{font-family:Georgia,serif}.page .lead{font:19px/1.55 Georgia,serif}
 .desk-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;padding:19px 0;border-bottom:1px solid var(--line);margin-bottom:30px}
 .desk-nav a{color:var(--accent);font:17px Georgia,serif}.desk-nav button{padding:5px 9px;font:16px Georgia,serif}
 .desk-nav a:first-child{font-weight:bold}.desk-nav button:first-of-type{margin-left:auto}
 .panel,.reading,.stack button{border-radius:2px;box-shadow:none}
 summary{list-style:none;text-decoration:underline;text-underline-offset:4px}summary::-webkit-details-marker{display:none}
 .shelf{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;margin:30px 0}
 .shelf section{border-top:3px double var(--line);padding:15px 0}
 .shelf a{display:block;padding:8px 0;border-bottom:1px solid var(--line);text-decoration:none}
 .shelf a:hover{text-decoration:underline}.shelf h2{font-size:26px}
 .page .eyebrow{font:600 13px Georgia,serif;letter-spacing:.13em}.footer{font-size:15px}
 #home .lead{max-width:730px}
 .vm-head nav{flex-wrap:nowrap}.vm-head .vm-wrap{padding-inline:0}
 @media(max-width:740px){.shelf{display:block}.desk-nav button:first-of-type{margin-left:0}.wrap{width:90%}.page .stack,.page .panel,.page .reading,.page .controls>*{min-width:0;max-width:100%}.page{overflow-wrap:anywhere}}
 `;
 const desk=`<section class="page" id="home"><p class="eyebrow">Tools for independent reading</p><h1>The Study Desk</h1>
 <p class="lead">Compare passages, follow a word through Scripture or keep a record of your reading. For guided lessons, visit <a href="${origin}/courses">Courses</a>.</p>
 <p><a href="#read" id="last">Resume reading</a></p>
 <div class="shelf"><section><h2>Read and listen</h2><a href="#read">Bible with verse notes</a><a href="#readingpath">Weekly reading plan</a><a href="#plan">Chapter record</a><a href="#memory">Verse practice</a><a href="#lectures">Lectures and sermons</a></section>
 <section><h2>Look up a passage</h2><a href="#search">Concordance</a><a href="#research">Parallel passages and folios</a><a href="#dictionary">Dictionaries</a><a href="#survey">Book guides</a><a href="#timeline">Timeline</a></section>
 <section><h2>Study further</h2><a href="#notebook">Verse notes and bookmarks</a><a href="#practicum">Research projects</a><a href="#academy">Supplementary seminars</a><a href="#doctrine">Topical outlines</a><a href="#library">Reference links</a></section></div>
 ${standalone?'<p>This desk keeps notes at study.veymont.io. <a href="#notebook">Download your desk records</a> to carry them into My Notebook at veymont.io.</p>':''}</section>`;
 let html=JSON.parse(source.split('\n')[0].slice(13,-1));
 html=html.replace(/<meta name="description"[^>]+><title>[^<]*<\/title>/,()=>meta);
 html=html.replace(/<a class="skip".*?<\/header>/,chrome(header))
 .replace('</style>','</style><link rel="stylesheet" href="'+origin+stylesheet+'"><style>'+style+'</style>')
 .replace(/<section id="home".*?<\/section>/,`<div class="desk-nav"><a href="#home">Desk index</a><a href="#read">Read</a><a href="#search">Search</a><a href="#research">Compare</a><a href="#notebook">Verse notes</a><button id="command">Find a tool</button><a href="${origin}/music" target="_blank" rel="noopener">Study music</a><button id="theme">Light or dark</button></div>${desk}`)
 .replace('</main>', '</main>'+chrome(footer))
 .replaceAll('Veymont · Original lessons','Original lessons').replaceAll('Veymont’s reading text','the common text').replaceAll('inside Veymont','in this reader').replaceAll('leaving Veymont','leaving the desk').replaceAll('Veymont ·','')
 .replace('The open school · lifetime curriculum','Supplementary reading').replace('Learn slowly. Learn deeply.','Seminars from the archive')
 .replace('Rightly dividing.','Topical outlines').replace('Original study outlines from a KJV-first, dispensational Baptist perspective. These are study aids, not inspired commentary or quotations from Peter Ruckman.','These older outlines present a dispensational Baptist reading. Compare the treatments of grace, the church and the kingdom in <a href="'+origin+'/courses">the guided courses</a>.')
 .replace('["Study","academy","Guided curriculum and personal study record"]','["Seminars","academy","Earlier seminars and reflections"]')
 .replace('Veymont Academy','Guided courses').replace('Courses, examinations and the existing school.','Guided lessons in Scripture and theology.')
 .replace(/VEYMONT · Scripture, doctrine, endurance.*?<\/footer>/,'<a href="#library">Desk sources</a></footer>')
 .replace('Your notebook.','Verse notes and bookmarks').replace('Export notebook (.json)','Download verse notes')
 .replace('<button id="export"', '<button id="all-desk">Download all desk records</button><button id="export"')
 .replace(/\b[▸►▶→←▼›»]\s*|[▸►▶→←▼›»] */gu,'')
 .replace("if(!$('commanddialog').open)","if(!$('commanddialog').showModal){page('index');return}if(!$('commanddialog').open)")
 .replace('route();\n</script>',`$('all-desk').onclick=()=>{
 const data={};for(const k of ['archive-bookmarks','course-record','dark','entries','folios','last','memory-history','path-pace','projects','read','size']){const value=load(k,null);if(value!==null)data[k]=value}
 if(!Object.keys(data).length){alert('No saved desk records yet.');return}
 downloadText('Veymont-Desk.json',JSON.stringify({school:'Veymont Desk',data}))
 };route();\n</script>`);
 html=html.replace(/let ambientContext[\s\S]*?toggleAmbient;/,'').replaceAll('stopAmbient();','')
 .replace(/Music: <a href="https:\/\/wsos.app.*?CC0 1.0\./,'')
 .replace("bt.append(el('span',vv.number,'num'),document.createTextNode(vv.text));",`bt.append(el('span',vv.number,'num'));
 let pos=0;
 for(const [from,to] of (letterIndex[b]?.[c+':'+vv.number]||[])){
  bt.append(document.createTextNode(vv.text.slice(pos,from)),el('span',vv.text.slice(from,to),'christ'));pos=to;
 }
 bt.append(document.createTextNode(vv.text.slice(pos)));`)
 .replace('async function showChapter(b,c,v)','const letterIndex='+JSON.stringify(books.map(b=>red[b.id]||null))+';async function showChapter(b,c,v)');
 html=html.replace('async function showChapter(b,c,v)',`async function oneChapter(b,c){
   const id=${JSON.stringify(books.map(b=>b.id))}[b];
${standalone?`   try{
    const r=await fetch('/scripture/'+id+'.json');if(!r.ok)throw Error();
    return {verses:(await r.json())[c-1].map((text,i)=>({text,number:i+1}))}
   }catch{
    return (await getBible())[b].chapters[c-1]
   }`:`   const r=await fetch('/scripture/'+id+'.json');if(!r.ok)throw Error();
   return {verses:(await r.json())[c-1].map((text,i)=>({text,number:i+1}))}`}
  }
  async function showChapter(b,c,v)`)
  .replace('const data=await getBible();if(token!==renderID)return;const chapter=data[b].chapters.find(x=>x.chapter===c);','const chapter=await oneChapter(b,c);if(token!==renderID)return;')
  .replace(/Scripture text: <a href="https:\/\/midvash.*?In-reader cross-references/,'<a href="'+origin+'/scripture/SOURCE.md">Chapter text</a> · <a href="https://midvash.com/open-source/bible-data">Midvash KJV concordance</a>. In-reader cross-references');
 // Bring the reader’s chosen passages into the existing comparison folio.
 html=html.replace("if(p==='research')renderResearch();",`if(p==='research'){
   renderResearch();
   if(b&&b.length<=1000){
    let q='';try{q=decodeURIComponent(b)}catch{}
    const parts=q.split(';');
    if(q&&q.length<=300&&parts.length<=4&&parts.every(parsePassage)){
     $('comparequery').value=q;compare(q)
    }
   }
  }`)
 .replace("const data=await getBible();if(seq!==compareToken)return;const results=parsed.map(p=>{const chapter=data[p.b].chapters.find(x=>x.chapter===p.c),vs=",
  "const chapters=await Promise.all(parsed.map(p=>oneChapter(p.b,p.c)));if(seq!==compareToken)return;const results=parsed.map((p,i)=>{const chapter=chapters[i],vs=")
 .replace("line.append(el('span',v.number,'num'),document.createTextNode(v.text));",`line.append(el('span',v.number,'num'));
   let pos=0;
   for(const [from,to] of (letterIndex[p.b]?.[p.c+':'+v.number]||[])){
    line.append(document.createTextNode(v.text.slice(pos,from)),el('span',v.text.slice(from,to),'christ'));pos=to;
   }
   line.append(document.createTextNode(v.text.slice(pos)));`);
 // Reader and desk share a notebook on the school origin. Do not let an
 // older desk tab replace notes written from a Bible chapter.
 if(!standalone)html=html
  .replace('function choose(v,t){', "function choose(v,t){entries=load('entries',entries);")
  .replace('function updateEntry(change){if(!selected)return;', "function updateEntry(change){if(!selected)return;entries=load('entries',entries);")
  .replace("if(confirm('Delete this entry?')){delete entries[k];", "if(confirm('Delete this entry?')){entries=load('entries',entries);delete entries[k];")
  .replace('function renderEntries(){', `function syncReader(){
    const k=key(...current,selected),formerly=entries[k]?.note||'';
    entries=load('entries',{});
    if(selected){
      $('save-bookmark').textContent=entries[k]?.bookmark?'Remove bookmark':'Save bookmark';
      if($('note').value===formerly)$('note').value=entries[k]?.note||'';
      else if(formerly!==(entries[k]?.note||''))$('note-status').textContent='A saved note changed in another tab. Save this draft to replace it.';
    }
    if(!$('notebook').hidden)renderEntries()
  }
  window.addEventListener('storage',e=>{if(e.key==='veymont-entries'||e.key===null)syncReader()});
  window.addEventListener('pageshow',e=>{if(e.persisted)syncReader()});
  function renderEntries(){`);
 // Use a same-origin request for the separate desk. Its legacy full-text
 // concordance is still available if a book cannot be loaded independently.
 const bookHandler=standalone?`if(url.pathname.startsWith('/scripture/')){
  if(request.cf?.country==='GB')return new Response('Unavailable in this region',{status:451,headers});
  if(!${JSON.stringify(books.map(b=>'/scripture/'+b.id+'.json'))}.includes(url.pathname))return new Response('Unknown book',{status:404,headers});
  try{
   const res=await fetch('https://veymont.io'+url.pathname,{redirect:'error'});
   if(res.ok&&res.headers.get('Content-Type')?.includes('application/json'))return new Response(request.method==='HEAD'?null:res.body,{headers:{...headers,'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, max-age=3600'}});
  }catch{}
  return new Response('Book temporarily unavailable',{status:503,headers});
 }`:'';
 const code=source.slice(source.indexOf('export default'))
 .replace("const headers={","const headers={...(url.pathname.startsWith('/api/')?{'X-Robots-Tag':'noindex'}:{}),")
 .replace(/if\(url.pathname==='\/api\/ambient'\).*?(?=if\(url.pathname)/,"if(url.pathname==='/api/ambient')return Response.redirect('https://veymont.io/listen/matins.mp3',302);").replace("if(url.pathname!=='/')","if(url.pathname!=='/'&&url.pathname!=='/desk-tools')")
 .replace("connect-src 'self';",standalone?"connect-src 'self';":"connect-src 'self' https://veymont.io;")
 .replace("if(url.pathname==='/api/kjv')",bookHandler+"if(url.pathname==='/api/kjv')")
 .replace("style-src 'unsafe-inline';", "style-src 'unsafe-inline' 'self' https://veymont.io; font-src 'self' https://veymont.io; img-src 'self' https://veymont.io;")
 .replace("if(url.pathname==='/api/kjv')", "if(request.cf?.country==='GB'&&url.pathname==='/api/kjv')return new Response('Unavailable in this region',{status:451});if(url.pathname==='/api/kjv')")
 .replace("if(url.pathname==='/api/audio-index'){","if(url.pathname==='/api/audio-index'){if(request.cf?.country!=='US')return new Response('Use the audio catalogue for source links.',{status:451});")
 .replace("if(volumeMatch){","if(volumeMatch){if(request.cf?.country!=='US')return new Response('Unavailable in this region',{status:451});");
 return 'const HTML = '+JSON.stringify(html)+';\n'+code;
}
