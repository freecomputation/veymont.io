// Optional public-school progress, separate from private notebooks and manuscripts.
// The server authenticates every read/write and compares the account and revision.
(function(){
 'use strict';
// The same allowlist runs before upload in the classic browser script. Keep it
// self-contained so an independent copy needs no module loader or eval.
function publicPosition(key,row){
 if(typeof key!=='string'||key.length>190)return null;
 const [kind,...rest]=key.split(':'),id=rest.join(':');
 const slug=/^[a-z0-9][a-z0-9-]{0,79}$/,watch=/^\/watch\/[a-z0-9][a-z0-9-]{0,79}$/;
 const reading=/^\/(?:watch\/[a-z0-9-]+|library\/pg-\d+|(?:study|encyclopedia|resources|institute)\/[a-z0-9-]+\/[a-z0-9-]+|(?:language|atlas|dictionary\/historical|collections)\/[a-z0-9-]+|scripture\/[a-z0-9-]+\/\d+\/\d+|scripture\/index\?book=[a-z0-9-]+&chapter=\d{1,3}|(?:bible|courses)\/[a-z0-9-]+\/\d+|(?:lesson|guided(?:\/plan)?)\/\d+|close-reading\/[a-z0-9-]+\/\d+(?:\/[1-3])?|new-testament\/[a-z0-9-]+\/\d+(?:\/[1-5])?|(?:topics|languages|seminary)\/[a-z0-9-]+\/(?:\d+|exam)|questions\/[a-z0-9-]+(?:\/guide)?|bibliography\/(?:read\/pg-\d+|volume\/[a-z0-9-]+|homiletic\/[a-z0-9-]+\/\d+|treasury\/(?:\d+|indexes)|luther))$/;
 const desk=/^\/desk-tools#(?:read\/\d{1,2}\/\d{1,3}|(?:academy|lectures|archive)\/\d{1,7})$/;
 const href=row?.href,clearing=row===null;
 if(!clearing&&(typeof href!=='string'||href.length>210))return null;
 let valid=false;
 switch(kind){
  case 'reading':valid=(reading.test(id)||desk.test(id))&&(clearing||href===id||
   /^(?:\/bibliography\/read|\/library)\/pg-\d+$/.test(id)&&href.startsWith(id)&&/^\?offset=\d{1,6}$/.test(href.slice(id.length))||
   id.startsWith('/collections/')&&href.startsWith(id)&&/^\?leaf=\d{1,6}$/.test(href.slice(id.length)));break;
  case 'media':valid=/^\/(?:lectures\/readings\/\d{3}|resources\/[a-z0-9-]{1,50}\/[a-z0-9-]{1,85})$/.test(id)&&(clearing||href===id);break;
  case 'film':valid=slug.test(id)&&(clearing||href==='/watch/'+id);break;
  case 'sermon':valid=/^\d{8,22}$/.test(id)&&(clearing||watch.test(href));break;
  case 'publisher':valid=/^\d{8,22}$/.test(id)&&(clearing||href.endsWith('#publisher-player')&&watch.test(href.split('#')[0])&&href.split('#').length===2);break;
  case 'youtube':valid=/^[a-zA-Z0-9_-]{11}$/.test(id)&&(clearing||watch.test(href)||href==='/desk-tools#lectures');break;
  case 'music':valid=slug.test(id)&&(clearing||href==='/music#'+id);break;
  case 'desk-audio':valid=/^\d{3}$/.test(id)&&(clearing||/^\/desk-tools#read\/\d{1,2}\/\d{1,3}\/0\/\d{3}$/.test(href)&&href.endsWith('/'+id));break;
  case 'desk-voice':valid=desk.test(id)&&!id.includes('#archive/')&&(clearing||href===id);break;
  case 'bible':valid=/^[a-z0-9-]{1,30}\/\d{1,3}$/.test(id)&&(clearing||href==='/bible/'+id+'#reading-actions');break;
  case 'lecture':valid=watch.test(id)&&(clearing||Number.isInteger(row.time)&&row.time>=1&&row.time<=6&&href===id+'#scene-'+row.time);break;
  case 'nt':valid=/^\/new-testament\/[a-z0-9-]{1,30}\/\d{1,3}\/[1-5]:\d{1,3}(?:-\d{1,3})?$/.test(id)&&
   (clearing||href===rest[0]+(rest[1].includes('-')?'#nt-listening':'#v'+rest[1]));break;
  case 'clip':valid=/^\/watch\/[a-z0-9-]{1,80}:[a-z0-9-]{1,30}\/\d{1,3}\/\d{1,3}(?:-\d{1,3})?$/.test(id)&&
   (clearing||href.startsWith(rest[0])&&/^#(?:scene-[1-6]|kjv-reading)$/.test(href.slice(rest[0].length)));break;
 }
 if(!valid||clearing)return valid?true:null;
 const {time,duration,updated}=row;
 const bounded=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
 if(!bounded(time)||!bounded(duration)||!Number.isSafeInteger(updated)||updated<=0||updated>4102444800000)return null;
 const out={time,duration,updated,href};
 if(kind==='reading'){
  if(Number.isFinite(row.ratio)&&row.ratio>=0&&row.ratio<=1)out.ratio=row.ratio;
  if(typeof row.anchor==='string'&&/^(?:v\d{1,3}|(?:p|entry|section|leaf|scene|case)-\d{1,7}|reading|teaching|discussion|study|transcript|archivetext|guided-work|lessontext|unitlecture|check)$/.test(row.anchor))out.anchor=row.anchor;
  if(Number.isInteger(row.offset)&&Math.abs(row.offset)<=1e8)out.offset=row.offset;
  for(const field of ['pin','segment'])if(bounded(row[field]))out[field]=row[field];
  if(Number.isInteger(row.verse)&&row.verse>0&&row.verse<=999)out.verse=row.verse;
 }
 if(kind==='bible'){
  if(typeof row.track!=='string'||!/^lv-kjv-[a-z0-9-]{1,72}$/.test(row.track)||!Number.isInteger(row.verse)||row.verse<1||row.verse>999||!['chapter','verse','endless'].includes(row.mode))return null;
  out.track=row.track;out.verse=row.verse;out.mode=row.mode;
 }
 return out;
}

// A newer explicit clear beats an old offline copy. Group clear dates also
// cover forgotten devices and do not retain a list of the erased references.
function mergePositions(left,right){
 const items={},removed={},clear={};
 const group=k=>/^(bible|nt|clip|desk-audio):/.test(k)?'audio':k.startsWith('film:')?'film':'';
 for(const source of [left,right]){
  for(const [k,t] of Object.entries(source?.clear||{}))clear[k]=Math.max(clear[k]||0,t);
  for(const [k,t] of Object.entries(source?.removed||{}))removed[k]=Math.max(removed[k]||0,t);
  for(const [k,item] of Object.entries(source?.items||{}))if(!items[k]||item.updated>items[k].updated)items[k]=item;
 }
 for(const k of new Set([...Object.keys(items),...Object.keys(removed)])){
  const cut=Math.max(clear.all||0,clear[group(k)]||0);
  if((removed[k]||0)<=cut)delete removed[k];
  if((items[k]?.updated||0)<=Math.max(cut,removed[k]||0))delete items[k];
  else delete removed[k];
 }
 const recent=(rows,date)=>Object.fromEntries(Object.entries(rows).sort(([a,x],[b,y])=>date(y)-date(x)||(a<b?-1:1)).slice(0,100));
 return {items:recent(items,x=>x.updated),removed:recent(removed,x=>x),clear};
}

 const get=id=>document.getElementById(id),panel=get('sync-panel'),key='veymont-sync-v1';
 const json=JSON.stringify,read=k=>JSON.parse(localStorage.getItem(k)||'null');
 const local=k=>read('veymont-'+k),raw=()=>localStorage.getItem(key);
 const positions=['chapter','study-location','close-location'];
 const fields=['academics','daily','guided','record','books','place',...positions];
 const isMap=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 function same(a,b){
  if(a===b)return true;
  return !!(a&&b&&typeof a==='object'&&typeof b==='object'&&
   Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>same(a[k],b[k])));
 }
 const blocked='Sync paused. Check this browser’s saved data and available storage before trying again.';
 function status(text){if(panel)get('sync-status').textContent=text}
 function state(){return read(key)}
 function save(s){localStorage.setItem(key,json(s))}
 let account=null,busy=false,timer,next=false;
 let option,positionToggle,studentOption,studentToggle;
 const codec=window.VeymontStudent;
 const diplomaOwner=s=>s?.active&&s.diplomas&&codec&&s.diplomaSession===localStorage.getItem('veymont.account-change')?s.owner:null;
 function studentControls(){
  if(!codec||!document.createElement)return;
  studentOption=document.createElement('div');studentOption.hidden=true;
  const label=document.createElement('label'),help=document.createElement('p');
  studentToggle=document.createElement('input');studentToggle.type='checkbox';studentToggle.id='sync-diplomas';studentToggle.autocomplete='off';
  studentToggle.setAttribute('aria-describedby','sync-diplomas-help');
  help.id='sync-diplomas-help';help.className='small';
  help.textContent='On each personal device, combine your schedule, completed readings, exam history, review topics and awards. Names, unfinished answers and manuscripts stay here. The best score stands. A local reset cannot erase synced marks.';
  label.append(studentToggle,' Sync diploma and Old Testament progress');
  studentOption.append(label,help);get('sync-status').parentNode.append(studentOption);
  studentToggle.onchange=()=>{
   try{
    const s=state();
    if(busy||!s?.active||s.owner!==account?.userId){controls(s);return}
    if(studentToggle.checked){
     s.diplomas=true;s.diplomaSession=localStorage.getItem('veymont.account-change');delete s.undo;
     save(s);return run('manual');
    }
    stopDiplomas(s);save(s);controls(s);
    status('Diploma sync is off on this device. Both copies have been kept.');
   }catch{status(blocked)}
  };
 }
 function stopDiplomas(s){
  delete s.diplomas;delete s.diplomaSession;
  for(const x of [s.base,s.pending?.here,s.undo,s.before])if(x)delete x.diplomas;
 }
 function diplomaWrites(writes,data){
  if(!codec.allowed(data))throw Error('storage');
  const f=local('four-years')??{version:1,marks:{},work:{},results:{},drafts:{},term:0};
  const i=local('independent')??{version:1,read:{},results:{},drafts:{},papers:{},awarded:{}};
  if(f.version!==1||i.version!==1||!isMap(f.marks)||!isMap(i.read)||!isMap(f.results)||!isMap(i.results))throw Error('storage');
  const oldFour=json(f),oldIndependent=json(i);
  Object.assign(f.marks,data.weeks);Object.assign(i.read,data.read);Object.assign(i.awarded,data.awarded);
  for(const [id,r] of Object.entries(data.results)){
   if(id.startsWith('year-'))f.results[id.slice(5)]=r;
   else i.results[id]=r;
  }
  if(window.validFourYears&&!window.validFourYears(f)||window.validIndependent&&!window.validIndependent(i))throw Error('storage');
  if(json(f)!==oldFour)writes.push(['veymont-four-years',json(f)]);
  if(json(i)!==oldIndependent)writes.push(['veymont-independent',json(i)]);
  if(!same(local('student')??codec.blank(),data.student))writes.push(['veymont-student',json(data.student)]);
 }
 function positionControls(){
  if(!window.VeymontResume||!document.createElement)return;
  const label=document.createElement('label');
  option=document.createElement('div');option.hidden=true;
  positionToggle=document.createElement('input');
  positionToggle.type='checkbox';positionToggle.id='sync-places';positionToggle.autocomplete='off';
  positionToggle.setAttribute('aria-describedby','sync-places-help');
  label.append(positionToggle,' Sync reading and playback positions');
  const help=document.createElement('p');
  help.className='small';help.id='sync-places-help';
  help.textContent='Share up to 100 recent public readings, scenes and recordings with this account. References, playback times, reading offsets and save or clear dates sync across devices you enable. Finishing or clearing a place removes it on those devices. Notes, searches and files stay here. Turning this off keeps both copies.';
  option.append(label,help);get('sync-status').parentNode.append(option);
  positionToggle.onchange=()=>{
   try{
    const s=state();
    if(!s?.active||s.owner!==account?.userId||busy){controls(s);return}
    if(positionToggle.checked){
     s.places=true;s.placeSession=localStorage.getItem('veymont.account-change');delete s.undo;
     save(s);return run('manual');
    }
    disconnectPositions(s);
    status('Position sync is off on this device. Your study progress still syncs.');
    controls(s);
   }catch{status(blocked)}
  };
 }
 function controls(s){
  if(!panel)return;
  const other=s&&account&&s.owner!==account.userId;
  if(studentOption){
   studentOption.hidden=!account||!!other||!s?.active;
   studentToggle.checked=!!diplomaOwner(s)&&!other;studentToggle.disabled=busy;
  }
  if(option){
   option.hidden=!account||!!other||!s?.active;
   positionToggle.checked=!!s?.places&&!other;
   positionToggle.disabled=busy||(!s?.places&&!window.VeymontResume.enabled());
  }
  for(const name of ['login','join'])get('sync-'+name).hidden=!!account;
  get('sync-enable').hidden=!account||!!other||!!s?.active;
  get('sync-now').hidden=!account||!!other||!s?.active;
  get('sync-disable').hidden=!s?.active;
  get('sync-restore').hidden=!s?.undo||!s.active||!account||!!other;
  for(const name of ['enable','now','restore'])get('sync-'+name).disabled=busy;
 }
 function validMap(o,test){
  if(!isMap(o)||!Object.keys(o).every(k=>test(k,o[k])))throw Error('storage');
  return o;
 }
 const stamp=/^\d{4}-\d\d-\d\d$/,index=/^[1-9]\d{0,3}$/;
 function entries(){
  const rows=local('entries')??{};
  if(!isMap(rows))throw Error('storage');
  return rows;
 }
 // Local recordings, free-form titles, filenames and search terms never
 // enter a request. Convert public catalogue filenames to stable numbers/IDs.
 const positionPrefix='vm-position:';
 function publicKey(k){
  if(k.startsWith('desk-audio:'))return k.replace(/^desk-audio:bible_(\d{3})_kjv_128kb\.mp3$/,'desk-audio:$1');
  if(k.startsWith('music:'))return k.replace(/^music:\/listen\/([a-z0-9-]+)\.mp3$/,'music:$1');
  return k;
 }
 const localKey=k=>positionPrefix+k.replace(/^desk-audio:(\d{3})$/,'desk-audio:bible_$1_kjv_128kb.mp3')
  .replace(/^music:([a-z0-9-]+)$/,'music:/listen/$1.mp3');
 function sharing(s){
  return s?.active&&s.places===true&&window.VeymontResume?.enabled()?s.owner:null;
 }
 function safePositions(input){
  const items={},removed={},clear={};
  for(const [k,v] of Object.entries(input?.items||{})){
   const row=v&&publicPosition(k,v);
   if(isMap(row))items[k]=row;
  }
  const stamp=n=>Number.isSafeInteger(n)&&n>0&&n<=4102444800000;
  for(const [k,v] of Object.entries(input?.removed||{}))if(stamp(v)&&publicPosition(k,null))removed[k]=v;
  for(const k of ['all','audio','film'])if(stamp(input?.clear?.[k]))clear[k]=input.clear[k];
  return {items,removed,clear};
 }
 function localPositions(s){
  const rows=safePositions(s.erased);
  for(let i=0;i<localStorage.length;i++){
   const name=localStorage.key(i);
   if(!name?.startsWith(positionPrefix))continue;
   const k=publicKey(name.slice(positionPrefix.length));
   if(!publicPosition(k,null)||!window.VeymontResume.enabled(k))continue;
   try{
    const row=publicPosition(k,read(name));
    if(isMap(row))rows.items[k]=row;
   }catch{/* Ignore an individual unreadable position. */}
  }
  // Missing rows can mean a capacity eviction. Only a real clear or finish
  // deletes another device's copy, even after an interrupted connection.
  return mergePositions(rows,safePositions(s.base?.resume));
 }
 function titleFor(k,row){
  const [kind,id]=k.split(':');
  if(kind==='desk-audio')return 'KJV recording · Part '+Number(id);
  const path=row.href.split(/[?#]/)[0],label=path.split('/').slice(2).join(' ')||'Study Desk';
  const readable=label.replaceAll('-',' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
  if(kind==='bible')return readable+' · KJV';
  if(kind==='music')return 'Study music · '+id.replaceAll('-',' ');
  if(kind==='nt'||kind==='clip')return readable+' · '+k.split(':').at(-1);
  return readable;
 }
 function positionWrites(writes,s,incoming){
  const positions=safePositions(incoming),imported={};
  let slots=200;
  for(let i=0;i<localStorage.length;i++){
   const name=localStorage.key(i);
   if(!name?.startsWith(positionPrefix))continue;
   slots--;
   const k=publicKey(name.slice(positionPrefix.length));
   if(!publicPosition(k,null))continue;
   const group=/^(bible|nt|clip|desk-audio):/.test(k)?'audio':k.startsWith('film:')?'film':'';
   const cut=Math.max(positions.clear.all||0,positions.clear[group]||0,positions.removed[k]||0);
   try{
    const t=read(name)?.updated;
    if(cut&&t<=cut&&!positions.items[k]){writes.push([name,null]);slots++}
    else if(t&&s.imported?.[k]===t)imported[k]=t;
   }catch{/* Ignore damaged rows. */}
  }
  for(const [k,row] of Object.entries(positions.items)){
   if(!window.VeymontResume.enabled(k))continue;
   const name=localKey(k);
   let old;
   try{old=read(name)}catch{/* A valid position can replace a damaged one. */}
   if(old?.updated>=row.updated)continue;
   // An import should never displace a local file or an unsynced bookmark.
   if(!old){
    if(slots<=0){status('Progress synced. This browser has room for 200 places. Additional positions stay on your account.');continue}
    slots--;
   }
   writes.push([name,json({...row,title:titleFor(k,row)})]);imported[k]=row.updated;
  }
  s.imported=imported;delete s.erased;
 }
 function disconnectPositions(s,changedAccount=false){
  if(changedAccount){
   // Remove copies imported solely from this account. Keep local work made
   // since import and never reconnect it to another account automatically.
   for(const [k,t] of Object.entries(s.imported||{})){
    if(!publicPosition(k,null))continue;
    const name=localKey(k);
    try{if(read(name)?.updated===t)localStorage.removeItem(name)}catch{/* An unreadable bookmark cannot be resumed. */}
   }
   delete s.imported;
  }
  delete s.places;delete s.placeSession;delete s.erased;
  for(const x of [s.base,s.pending?.here,s.undo,s.before])if(x)delete x.resume;
  save(s);
  if(changedAccount)window.dispatchEvent(new Event('veymont:places'));
 }
 window.VeymontPositionChange=(item,group)=>{
  try{
   const s=state();if(!s?.active||!s.places||account&&account.userId!==s.owner)return;
   const changes=safePositions(s.erased);
   if(item===null){
    const kind=group||'all';
    if(!['all','audio','film'].includes(kind))return;
    changes.clear[kind]=Date.now();
   }else{
    const k=publicKey(item);
    if(!publicPosition(k,null))return;
    changes.removed[k]=Date.now();
   }
   s.erased=mergePositions(changes);save(s);schedule(350);
  }catch{status(blocked)}
 };
 function snapshot(){
  // Project a strict allowlist. Never JSON-encode the whole notebook, verse
  // records (which also hold notes), private answers, or the recent answer trail.
  const out={},daily=local('daily'),guided=local('guided'),record=local('record');
  const marksBySubject=local('academics');
  if(marksBySubject)out.academics=validMap(marksBySubject,(k,v)=>
   /^(?:(?:[1-9]|1[01])-(?:[1-9]|1[0-8])|s[1-6]-(?:[1-7]|1[78])|l[1-3]-(?:[1-9]|1[0-2]|17)|t(?:[1-9]\d?|1\d\d|2[0-5]\d|260)-(?:[1-5]|17)|b(?:[1-9]|1\d|2[0-7])-[12]|d(?:[1-9]|1[0-4])-1)$/.test(k)&&Number.isInteger(v)&&v>=1&&v<=(k.endsWith('-17')?(k.startsWith('t')?5:8):1));
  if(daily){
   if(![365,730,1189].includes(daily.pace))throw Error('storage');
   out.daily={pace:daily.pace,done:validMap(daily.done,(k,v)=>index.test(k)&&+k<=1189&&typeof v==='string'&&stamp.test(v))};
  }
  if(guided){
   if(!Number.isInteger(guided.last))throw Error('storage');
   out.guided={last:guided.last,lessons:validMap(guided.lessons,(k,v)=>index.test(k)&&+k<=360&&[1,2,3].includes(v))};
  }
  if(record){
   if(!window.validStudyRecord(record))throw Error('storage');
   out.record={paused:false,days:record.days,lessons:record.lessons,recent:''};
  }
  for(const field of ['books','place']){
   const value=local(field);
   if(!value)continue;
   if(!Number.isInteger(value.done)||typeof value.pass!=='string'||!/^(?:x?[a-f0-9]+)$/.test(value.pass))throw Error('storage');
   if(value.done)out[field]={pass:value.pass,done:value.done};
  }
  for(const field of positions){
   const value=local(field);
   if(!value)continue;
   const close=field==='close-location',url=close?value:value.url;
   if(typeof url!=='string'||!/^\/(bible|courses|close-reading)\/[a-z0-9-]+\/(?:[1-9]\d{0,2}|paper)(?:\/[1-4])?$/.test(url))continue;
   if(close){out[field]=url;continue}
   // Titles are rebuilt from the reference, never copied from free-form text.
   const [,,id,ch]=url.split('/');
   const label=ch!=='paper'&&id==='psalms'?'Psalm':id.split('-').map(w=>w==='of'?w:w[0]?.toUpperCase()+w.slice(1)).join(' ');
   out[field]={url,name:label+(ch==='paper'?' · Final paper':' '+ch)};
   if(field==='chapter'&&Number.isInteger(value.verse)&&value.verse>0&&value.verse<=999){
    out[field].verse=value.verse;
    if(Number.isInteger(value.last)&&value.last>=value.verse&&value.last<=999)out[field].last=value.last;
   }
  }
  const marks={};
  for(const [id,row] of Object.entries(entries())){
   if(/^(?:[0-9]|[1-5][0-9]|6[0-5]):[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(id)&&row?.bookmark===true)marks[id]=1;
  }
  if(Object.keys(marks).length)out.bookmarks=marks;
  const s=state();
  if(diplomaOwner(s))out.diplomas=codec.project(local('four-years'),local('independent'),codec.load());
  if(sharing(s))out.resume=localPositions(s);
  return out;
 }

 // No shared event history exists before the first merge. Keep the larger
 // historical count for each overlap. From then on add only new local activity.
 function combine(here,there,base){
  const previous=base||{},out={};
  if(here.diplomas)out.diplomas=there.diplomas?codec.merge(there.diplomas,here.diplomas):here.diplomas;
  if(here.resume)out.resume=mergePositions(safePositions(there.resume),here.resume);
  const prefer=(a,b,was)=>b==null||base&&a!=null&&!same(a,was)?a:b;
  if(here.academics||there.academics){
   const scores={...there.academics};
   for(const [k,n] of Object.entries(here.academics||{}))scores[k]=Math.max(n,scores[k]||0);
   out.academics=scores;
  }
  if(here.daily||there.daily){
   const done={...there.daily?.done};
   for(const [k,date] of Object.entries(here.daily?.done||{})){
    if(!done[k]||date<done[k])done[k]=date;
   }
   out.daily={pace:prefer(here.daily?.pace,there.daily?.pace,previous.daily?.pace),done};
  }
  if(here.guided||there.guided){
   const lessons={...there.guided?.lessons};
   for(const [k,n] of Object.entries(here.guided?.lessons||{}))lessons[k]=Math.max(n,lessons[k]||0);
   out.guided={last:prefer(here.guided?.last,there.guided?.last,previous.guided?.last),lessons};
  }
  for(const k of [...positions,'books','place']){
   // The server unions both opaque milestone tokens, including a student's
   // existing completions when a second device is first connected.
   const stamp=k==='books'||k==='place';
   const value=stamp&&!base&&here[k]?here[k]:prefer(here[k],there[k],previous[k]);
   if(value)out[k]=value;
  }
  const marks={...there.bookmarks};
  for(const k of Object.keys(previous.bookmarks||{}))if(!here.bookmarks?.[k])delete marks[k];
  for(const k of Object.keys(here.bookmarks||{}))if(!previous.bookmarks?.[k])marks[k]=1;
  if(Object.keys(marks).length)out.bookmarks=marks;
  if(here.record||there.record){
   const cloud=there.record,localRecord=here.record,last=previous.record;
   const sum=(a,b=0,c=0)=>base?Math.max(a,b,b+a-c):Math.max(a,b);
   const days={...cloud?.days},lessons={...cloud?.lessons};
   for(const [k,a] of Object.entries(localRecord?.days||{}))days[k]=sum(a,days[k],last?.days[k]);
   for(const [k,vals] of Object.entries(localRecord?.lessons||{})){
    const counts=vals.map((a,i)=>sum(a,lessons[k]?.[i],last?.lessons[k]?.[i]));
    counts[0]=Math.max(counts[0],counts[1]);
    lessons[k]=counts;
   }
   out.record={paused:false,days,lessons,recent:''};
  }
  return out;
 }
 function cookie(k,token){
  const id='vm_'+k;
  document.cookie=id+'='+(token||'none')+'; Max-Age='+(token?'31536000':'0')+'; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
  if(token&&!document.cookie.split(/;\s*/).includes(id+'='+token))throw Error('storage');
 }
 function apply(here,merged,s){
  const writes=[],marks=[],changed=[];
  const studentChanged=diplomaOwner(s)&&merged.diplomas&&!same(here.diplomas,merged.diplomas);
  if(studentChanged)diplomaWrites(writes,merged.diplomas);
  for(const k of fields){
   if(same(here[k],merged[k]))continue;
   let v=merged[k];
   if(k==='record'&&v){
    const old=local(k);
    v={...v,paused:!!old?.paused,recent:old?.recent||''};
   }
   if(k==='books'||k==='place')marks.push([k,v?.pass,here[k]?.pass]);
   writes.push(['veymont-'+k,v?json(v):null]);
  }
  if(!same(here.bookmarks,merged.bookmarks)){
   const data=entries();
   for(const id of Object.keys(here.bookmarks||{}))if(!merged.bookmarks?.[id]){
    if(data[id]?.note)data[id].bookmark=false;else delete data[id];
   }
   for(const id of Object.keys(merged.bookmarks||{}))if(!here.bookmarks?.[id]){
    data[id]={...data[id],bookmark:true};
   }
   writes.push(['veymont-entries',json(data)]);
  }
  const beforePlaces=writes.length;
  if(sharing(s)&&merged.resume)positionWrites(writes,s,merged.resume);
  // All mutation is synchronous, after a fresh snapshot and account check.
  // Retain the original state if the browser hits a quota during the merge.
  const put=(k,v)=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v);
  try{
   for(const [k,v] of [...writes,[key,json(s)]]){
    changed.push([k,localStorage.getItem(k)]);put(k,v);
   }
   for(const [k,t] of marks)cookie(k,t);
  }catch{
   for(const [k,v] of changed.reverse())put(k,v);
   for(const [k,,t] of marks)cookie(k,t);
   throw Error('storage');
  }
  if(studentChanged)window.dispatchEvent(new Event('veymont:student-sync'));
  if(writes.length)window.dispatchEvent(new StorageEvent('storage',{key:null}));
  if(writes.length>beforePlaces)window.dispatchEvent(new Event('veymont:places'));
  // Only refresh server-rendered totals on the dashboard. A student may
  // have an unsaved answer, sermon or transcript name on another page.
  if(marks.length&&panel){
   if(location.pathname==='/my-study'||location.pathname==='/my-stats'&&!get('certificate-student')?.value&&!get('include-dates')?.checked&&!get('include-practice')?.checked){
    location.reload();return;
   }
   status('Synced. Refresh when ready to see the updated course totals.');
  }
 }
 function refreshable(){
  return !get('restore-preview')||get('restore-preview').hidden;
 }
 async function request(body,owner,student){
  const login=localStorage.getItem('veymont.account-change');
  const opts={method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error'};
  if(body){
   opts.headers={'Content-Type':'application/json'};opts.body=json(body);
   opts.keepalive=opts.body.length<48000;
  }
  if(student)opts.headers={...opts.headers,'X-Veymont-Diplomas':student};
  if(owner)opts.headers={...opts.headers,'X-Veymont-Positions':owner};
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const r=await fetch('/api/progress',{...opts,signal:controller.signal});
   if(!r.ok&&r.status!==409)throw Error(String(r.status));
   const result=await r.json();
   if(localStorage.getItem('veymont.account-change')!==login)throw Error('403');
   if(result.data?.diplomas){
    if(!student||student!==result.userId)delete result.data.diplomas;
    else if(!codec.allowed(result.data.diplomas))throw Error('storage');
   }
   if(result.data?.resume){
    if(owner&&owner===result.userId)result.data.resume=safePositions(result.data.resume);
    else delete result.data.resume;
   }
   if(!result?.userId||typeof result.username!=='string'||!Number.isInteger(result.revision))throw Error('network');
   return {result,conflict:r.status===409};
  }finally{clearTimeout(timeout)}
 }
 function id(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 }
 function ready(s){
  return s.active?'Progress synced for '+account.username+' at '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'.':
   'Signed in as '+account.username+'. Turn on sync to combine the progress here with your account.';
 }
 function connect(s){
  const here=snapshot();
  const newLink=s||{owner:account.userId,device:id(),before:here};
  newLink.active=true;
  save(newLink);return newLink;
 }
 async function exchange(intent){
  if(!refreshable())return;
  let expected=raw(),s=state();
  if(!s?.active&&!panel)return;
  const consent=intent==='enable'?account?.userId:null;
  // A phone may suspend a tab as soon as it is backgrounded. For the last
  // save, POST against the last authenticated revision without first waiting
  // for another GET. If it is stale, the server supplies the newer revision.
  let result;
  const owner=sharing(s),student=diplomaOwner(s);
  if(intent==='flush'){
   if(!s?.active||!s.base||s.pending||s.owner!==account?.userId)return;
   result={...account,revision:s.revision,data:{...s.base,receipts:s.receipts}};
  }else result=(await request(null,owner,student)).result;
  if(raw()!==expected||!refreshable())return;
  account={userId:result.userId,username:result.username};
  if(s&&s.owner!==account.userId||consent&&consent!==account.userId){
   if(s?.diplomas){stopDiplomas(s);save(s)}
   if(s?.places||s?.imported)disconnectPositions(s,true);
   status('This browser belongs to another study account. Sign in to the original account or use a separate browser profile.');return;
  }
  if(consent){
   s=connect(s);expected=raw();
  }
  if(!s?.active){status(ready({active:false}));return}
  if(owner!==sharing(s)||student!==diplomaOwner(s)){next=true;return}
  const here=snapshot();
  for(let tries=0;tries<4;tries++){
   if(result.userId!==s.owner)throw Error('403');
   if(result.revision<(s.revision||0))throw Error('older');
   const {receipts={},...there}=result.data||{};
   // A dropped response may follow a successful commit. In that case the
   // server has already counted the deltas up to our pending local snapshot.
   const seen=receipts[s.device]||0,acked=s.pending&&seen>=s.pending.seq;
   const merged=combine(here,there,acked?s.pending.here:s.base);
   if(same(merged,there))break;
   if(!seen&&Object.keys(receipts).length>=128)throw Error('limit');
   if(acked){s.base=s.pending.here;s.revision=result.revision;delete s.undo;delete s.before}
   s.pending={seq:seen+1,here};
   save(s);expected=raw();
   const update=await request({userId:s.owner,revision:result.revision,
    data:{...merged,receipts:{...receipts,[s.device]:s.pending.seq}}},owner,student);
   if(raw()!==expected||!refreshable())return;
   if(!same(here,snapshot())){next=true;return}
   result=update.result;
   if(!update.conflict)break;
   if(tries===3)throw Error('network');
  }
  if(raw()!==expected||!refreshable())return;
  if(result.userId!==s.owner)throw Error('403');
  if(!same(here,snapshot())){next=true;return}
  const {receipts={},...data}=result.data||{};
  s.receipts=receipts;
  if(!s.base&&s.before){
   if(!same(data,here)&&same(here,s.before))s.undo=s.before;
   delete s.before;
  }else if(!same(s.base,here)||!same(s.base,data))delete s.undo;
  s.base=data;s.revision=result.revision;delete s.pending;
  status(ready(s));
  apply(here,data,s);
 }
 function notice(error){
  const code=error.message;
  if(code==='401'||code==='403'){
   account=null;
   const s=state();
   if(s?.diplomas){stopDiplomas(s);save(s)}
   if(s?.places||s?.imported)disconnectPositions(s,true);
   status('Sign in to your Veymont account to sync progress across devices. You can always study here without signing in.');
  }else if(code==='storage'||error instanceof SyntaxError||error.name==='QuotaExceededError')status(blocked);
  else if(code==='older')status('Your account copy is older than the copy here. Sync paused to keep both safe.');
  else if(code==='400'||code==='413'||code==='422'||code==='limit')status('Your progress could not be combined. Keep this browser’s copy and back it up in My Notebook.');
  else status('Unable to connect. Your progress stays here. Sync will retry when you return or reconnect.');
 }
 async function run(intent){
  if(busy){next=true;return}
  busy=true;
  try{
   controls(state());
   if(intent!=='flush'&&navigator.locks?.request)await navigator.locks.request(key,()=>exchange(intent));
   else await exchange(intent);
  }catch(e){notice(e)}
  finally{
   busy=false;
   try{controls(state())}catch{status(blocked)}
   if(next){next=false;schedule(750)}
  }
 }
 function schedule(delay){
  clearTimeout(timer);
  timer=setTimeout(()=>run('auto'),delay);
 }
 function turnOff(undo){
  try{
   const s=state();if(!s?.active)return;
   if(undo){
    if(!s.undo||s.pending||s.owner!==account?.userId||!same(snapshot(),s.base)){
     status('There is newer work here. Undo is unavailable to protect it.');return;
    }
    if(!confirm('Stop syncing and return this browser to its progress before the first sync? Your account copy and writing stay unchanged.'))return;
    const before=s.undo;
    s.active=false;delete s.undo;
    apply(s.base,before,s);
    status('First sync undone on this device. Your account copy is unchanged.');
   }else{
    s.active=false;delete s.undo;stopDiplomas(s);disconnectPositions(s);
    status('Sync stopped on this device. Its progress and your account copy have been kept.');
   }
   controls(s);
  }catch{status(blocked)}
 }
 try{
  const linked=state();
  // The browser does not deliver a storage event to the tab that changed
  // accounts. Check that tab's last login before its first request too.
  if(linked?.diplomas&&!diplomaOwner(linked)){stopDiplomas(linked);save(linked)}
  if(linked?.places&&linked.placeSession!==localStorage.getItem('veymont.account-change'))disconnectPositions(linked,true);
  if(panel){
   panel.hidden=false;studentControls();positionControls();
   get('sync-enable').onclick=()=>run('enable');
   get('sync-now').onclick=()=>run('manual');
   get('sync-disable').onclick=()=>turnOff(false);
   get('sync-restore').onclick=()=>turnOff(true);
   controls(state());
  }
  if(!panel&&!state()?.active)return;
 }catch{status(blocked);return}
 // Check for changes after the existing study handlers save, including
 // asynchronous course checks and the time counter. Never intercept writes.
 window.addEventListener('online',()=>schedule(0));
 window.addEventListener('focus',()=>schedule(200));
 window.addEventListener('pageshow',()=>schedule(0));
 window.addEventListener('storage',e=>{
  if(e.key==='veymont.account-change'){
   account=null;
   try{
    const s=state();
    if(s?.diplomas){stopDiplomas(s);save(s)}
   if(s?.places||s?.imported)disconnectPositions(s,true);
    controls(s);schedule(0);
   }catch{status(blocked)}
  }
  if(e.key===key){
   try{controls(state());if(!state()?.active)status('Sync is off on this device.')}catch{status(blocked)}
  }
 });
 function dirty(){
  try{
   const s=state();
   return s?.active&&(!s.base||s.pending||!same(snapshot(),s.base));
  }catch{status(blocked);return false}
 }
 function changed(){if(!busy&&dirty())schedule(0)}
 window.addEventListener('veymont:student-update',()=>{if(!busy)changed();else next=true});
 document.addEventListener('click',()=>setTimeout(changed,500));
 document.addEventListener('change',()=>setTimeout(changed,150));
 function flush(){if(!busy&&dirty())run('flush')}
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)flush();else schedule(0);
 });
 window.addEventListener('pagehide',flush);
 window.setInterval(()=>{if(!document.hidden)changed()},6000);
 window.setInterval(()=>{if(!document.hidden&&navigator.onLine!==false)schedule(0)},60000);
 schedule(0);
})();
