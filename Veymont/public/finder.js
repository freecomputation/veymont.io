// This page reads the notebook in place. No persistent index, query string or remote search.
(function(){
 'use strict';
 const by=id=>document.getElementById(id);
 const panel=by('find-writing');
 if(!panel)return;
 const books=JSON.parse(by('my-verses').getAttribute('data-books'));
 const lessons=JSON.parse(panel.getAttribute('data-lessons'));
 const query=by('finder-query'),scope=by('finder-scope'),count=by('finder-count');
 const results=by('finder-results'),more=by('finder-more'),clear=by('finder-clear');
 const journal=by('journal'),archive=window.studyArchive;
 const size=6;
 let rows=null,partial=false,serial=0,busy=false,timer;
 function node(tag,text){
  const el=document.createElement(tag);el.textContent=text;return el
 }
 function local(key){
  try{return JSON.parse(localStorage.getItem('veymont-'+key))}
  catch{partial=true;return null}
 }
 function label(b){return b[1]==='psalms'?'Psalm':b[0]}
 function collect(notes){
  const list=[];
  if(!notes||typeof notes!=='object'||Array.isArray(notes)){partial=true;notes={}}
  for(const [key,n] of Object.entries(notes)){
   // Reuse the same shape and local path checks as a notebook restore.
   if(!archive.valid({notes:{[key]:n},place:{done:0,pass:''}})||!Number.isFinite(n.date)||
      (!!n.sermon!==key.startsWith('sermon-'))){partial=true;continue}
   const fields=[],s=n.sermon;
   if(s){
    fields.push(s.passage,s.claim);
    for(const p of s.points)fields.push(p.heading,p.ref,p.notes,p.ask);
    fields.push(s.appeal)
   }else if(!n.body.trim()&&!n.later.trim())continue;
   let title=s?s.title.trim()||s.passage.trim()||'Untitled sermon':n.title.trim()||'Study notes';
   const chapter=/^\/courses\/([a-z0-9-]+)\/(\d+)$/.exec(n.href);
   if(chapter){
    const b=books.find(x=>x[1]===chapter[1]);
    if(b&&/^[1-9]\d{0,2}$/.test(n.verse)&&n.verse<=b[3][chapter[2]-1]){
     const name=label(b)+' '+chapter[2];
     title=name+':'+n.verse+(title===name?'':' · '+title)
    }
   }
   fields.push(n.body,n.later);
   const kind=s?'sermon':'study',type=s?'Sermon':key.startsWith('close-')?'Close reading':
    key.startsWith('topic-')?'Topical study':key.startsWith('tutorial-')?'Question of faith':'Course note';
   list.push({kind,type,title,date:n.date,fields,later:n.later.trim(),href:n.href+(s?'':'#study-text')})
  }
  const verses=local('entries');
  if(verses!==null&&(!verses||typeof verses!=='object'||Array.isArray(verses)))partial=true;
  else for(const [key,v] of Object.entries(verses||{})){
   const m=/^(0|[1-9]\d?):([1-9]\d{0,2}):([1-9]\d{0,2})$/.exec(key),b=m&&books[m[1]];
   if(!b||!(b[3][m[2]-1]>=+m[3])||!v||typeof v!=='object'){partial=true;continue}
   const note=typeof v.note==='string'?v.note.trim():'',text=typeof v.text==='string'?v.text:'';
   if(!note&&v.bookmark!==true)continue;
   const title=label(b)+' '+m[2]+':'+m[3];
   list.push({kind:'verse',type:note?'Verse note':'Bookmark',title,fields:[note,text],
    date:typeof v.updated==='string'?Date.parse(v.updated)||0:0,href:'/bible/'+b[1]+'/'+m[2]+'#note-v'+m[3]})
  }
  lessons.forEach(([title,ref],i)=>{
   const text=local('response-'+(i+1));
   if(typeof text==='string'&&text.trim())list.push({kind:'seminar',type:'Seminar note',
    title:title+' · '+ref,fields:[text],href:'/lesson/'+(i+1)+'#reflection',date:0})
  });
  const book=local('journal');
  if(typeof book==='string'&&book.trim())list.push({kind:'journal',type:'Journal',title:'Commonplace book',fields:[book],date:0});
  return list.sort((a,b)=>b.date-a.date)
 }

 // Only letter/number tokens ever enter a pattern. Keep punctuation in the
 // original excerpt and return native string offsets for textarea selection.
 function patterns(value){
  const parts=value.toLowerCase().replace(/[“”]/g,'"').replace(/\bpsalms\b/g,'psalm')
   .match(/"[^"]+"|(?:[123]\s+)?(?:song\s+of\s+solomon|[a-z]+)\s+\d{1,3}:\d{1,3}|[^\s"]+/gu)||[];
  const gap='[^\\p{L}\\p{N}\\p{M}]';
  const all=new Set();
  for(const part of parts){
   const tokens=part.match(/[\p{L}\p{N}\p{M}]+/gu);
   if(!tokens)continue;
   // A Gospel citation must not turn up the same numbers in John's epistles.
   const gospel=tokens[0]==='john'&&/^\d+$/.test(tokens[1])&&/^\d+$/.test(tokens[2]);
   const prefix=gospel?'(?<!\\b[123]\\s+)':'';
   all.add(prefix+tokens.map(t=>t==='psalm'?'psalms?':t).join(gap+'+'))
  }
  return Array.from(all,t=>new RegExp('(?:^|'+gap+')('+t+')(?![\\p{L}\\p{N}\\p{M}])','iu'))
 }
 function hit(text,rule){
  const m=rule.exec(text);
  if(m){const end=m.index+m[0].length;return [end-m[1].length,end]}
 }
 function excerpt(box,text,rules){
  const spans=rules.map(rule=>hit(text,rule)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
  const start=Math.max(0,(spans[0]?.[0]||0)-60),end=Math.min(text.length,Math.max(start+205,spans[0]?.[1]||0));
  let pos=start;
  function plain(t){box.appendChild(document.createTextNode(t))}
  if(start)plain('…');
  for(const [a,b] of spans){
   if(b>end||a<pos)continue;
   plain(text.slice(pos,a));box.appendChild(node('mark',text.slice(a,b)));pos=b
  }
  plain(text.slice(pos,end)+(end<text.length?'…':''));
  return spans[0]
 }
 function entry(row,fields,rules){
  const item=node('article',''),title=node('a',''),body=node('p','');
  const later=scope.value==='later';
  item.appendChild(node('small',later?'Open question':row.type));
  title.href=later?row.href.replace(/#study-text$/,'#open-question'):row.href;
  excerpt(title,row.title,rules);item.appendChild(title);
  // A sermon can match by title, passage and a word deep in a point.
  const text=fields.find(t=>rules.some(r=>r.test(t)))||fields.find(t=>t.trim())||'';
  const range=excerpt(body,text,rules);
  if(text)item.appendChild(body);
  if(row.kind==='journal'){
   title.href='#journal';
   title.onclick=event=>{
    event.preventDefault();
    if(journal.value!==text||local('journal')!==text){
     count.textContent='The commonplace book has changed. Keep a copy of any edits before reloading.';return
    }
    journal.focus();
    journal.setSelectionRange(...(range||[0,0]));
    journal.scrollIntoView({block:'center'})
   }
  }
  return item
 }
 function show(){
  const rules=patterns(query.value.slice(0,160)),kind=scope.value;
  results.textContent='';more.hidden=true;
  const matches=[];
  if(rules.length||kind)for(const row of rows){
   if(kind&&(kind==='later'?!row.later:kind!==row.kind))continue;
   const fields=kind==='later'?[row.later]:row.fields;
   if(rules.every(r=>r.test(row.title)||fields.some(t=>r.test(t))))matches.push([row,fields])
  }
  let shown=0;
  function page(){
   const until=Math.min(matches.length,shown+size);
   for(;shown<until;shown++)results.appendChild(entry(...matches[shown],rules));
   more.hidden=shown===matches.length;
   count.textContent=(matches.length?
    (more.hidden?'':('Showing '+shown+' of '))+matches.length+(matches.length===1?' entry':' entries'):
    !kind&&!rules.length?'Enter a word or a passage.':'No entries match. Try another word or choose All writing.')+
    (partial?' Some saved entries could not be read. Keep your backup.':'')
  }
  more.onclick=page;page()
 }
 function active(){return !!(query.value.trim()||scope.value)}
 function update(){
  clear.hidden=!active();
  if(!active()){
   serial++;busy=false;rows=null;results.textContent='';more.hidden=true;more.onclick=null;count.textContent='';return
  }
  if(rows){show();return}
  if(busy)return;
  busy=true;count.textContent='Looking through this notebook…';
  const request=++serial;
  function receive(data){
   if(serial!==request)return;
   busy=false;partial=false;rows=collect(data?.notes);show()
  }
  if(archive)archive.exportAll(receive);else receive(null)
 }
 function refresh(){
  serial++;busy=false;rows=null;update()
 }
 query.oninput=()=>{clearTimeout(timer);if(!active())update();else timer=setTimeout(update,100)};
 scope.onchange=update;
 clear.onclick=()=>{query.value='';scope.value='';update();query.focus()};
 journal.addEventListener('input',()=>{if(active()){clearTimeout(timer);timer=setTimeout(refresh,150)}});
 document.addEventListener('veymont-writing-imported',refresh);
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 window.addEventListener('focus',refresh);
 window.addEventListener('storage',e=>{if(!e.key||/^veymont-(?:entries|journal|studies|response-\d+)$/.test(e.key))refresh()});
 panel.hidden=false;update()
})();
