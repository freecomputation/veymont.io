// Optional public-school progress, separate from private notebooks and manuscripts.
// The server authenticates every read/write and compares the account and revision.
(function(){
 'use strict';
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
 function controls(s){
  if(!panel)return;
  const other=s&&account&&s.owner!==account.userId;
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
  return out;
 }

 // No shared event history exists before the first merge. Keep the larger
 // historical count for each overlap. From then on add only new local activity.
 function combine(here,there,base){
  const previous=base||{},out={};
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
  if(writes.length)window.dispatchEvent(new StorageEvent('storage',{key:null}));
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
 async function request(body){
  const opts={method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error'};
  if(body){
   opts.headers={'Content-Type':'application/json'};opts.body=json(body);
   opts.keepalive=opts.body.length<48000;
  }
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const r=await fetch('/api/progress',{...opts,signal:controller.signal});
   if(!r.ok&&r.status!==409)throw Error(String(r.status));
   const result=await r.json();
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
  if(intent==='flush'){
   if(!s?.active||!s.base||s.pending||s.owner!==account?.userId)return;
   result={...account,revision:s.revision,data:{...s.base,receipts:s.receipts}};
  }else result=(await request()).result;
  if(raw()!==expected||!refreshable())return;
  account={userId:result.userId,username:result.username};
  if(s&&s.owner!==account.userId||consent&&consent!==account.userId){
   status('This browser belongs to another study account. Sign in to the original account or use a separate browser profile.');return;
  }
  if(consent){
   s=connect(s);expected=raw();
  }
  if(!s?.active){status(ready({active:false}));return}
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
    data:{...merged,receipts:{...receipts,[s.device]:s.pending.seq}}});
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
    s.active=false;delete s.undo;save(s);
    status('Sync stopped on this device. Its progress and your account copy have been kept.');
   }
   controls(s);
  }catch{status(blocked)}
 }
 try{
  if(panel){
   panel.hidden=false;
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
