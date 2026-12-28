// Personal records live with the student's notebook, including in the portable edition.
// No local assertion is treated as a verified credential or a publishing permission.
(function(){
 'use strict';
 const main='veymont-four-years',key='veymont-independent',root='/curriculum',numbers=['','I','II','III'];
 const titles=['','Diploma in Biblical Studies and Ministry','Advanced Diploma in Biblical Exposition','Diploma in Independent Biblical Research'];
 const departments=['Biblical Theology','Old Testament Studies','New Testament Studies','Dispensational Studies','Biblical Languages','Prophecy & Eschatology','Church History','Christian Apologetics','King James Bible & Manuscript Studies','Biblical Archaeology & Geography','Homiletics & Pastoral Ministry','Evangelism & Missions'];
 const cases=['Teaching a beginner','Grief','Disputes','The gospel','Safeguarding','Limits and referral'];
 const seminars=['Hebrew in context','Greek in context','Right division','The English Bible','Historical argument','Exposition and care'];
 const research=['Research methods','Source criticism','Close reading'];
 const tests=new Map();
 for(const [prefix,n,names] of [['dept',1,departments],['case',1,cases],['seminar',2,seminars],['research',3,research]])names.forEach((label,i)=>{
   const id=prefix+'-'+(i+1);
   tests.set(id,{id,label,n,read:prefix!=='dept',length:n===1?10:20});
 });
 for(const n of [2,3])tests.set('final-'+n,{id:'final-'+n,n,label:'Level '+numbers[n]+' final',read:false,length:30});
 const size=id=>tests.get(id)?.length||0,pass=(score,len)=>score*10>=len*9;
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const each=(x,fn)=>obj(x)&&Object.entries(x).every(([i,v])=>fn(i,v));
 const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const validForm=n=>int(n,999999)||int(n,1999999)&&n>1000000;
 const date=x=>int(x,8640000000000000)&&x>0;
 const level=k=>/^[123]$/.test(k),bytes=x=>new TextEncoder().encode(x).length;
 const clean=()=>({version:1,read:{},results:{},drafts:{},papers:{},awarded:{}});
 function validate(x){
  return obj(x)&&Object.keys(x).length===6&&x.version===1&&
   each(x.read,(id,v)=>tests.get(id)?.read&&v===true)&&
   each(x.results,(id,v)=>tests.has(id)&&obj(v)&&Object.keys(v).length===5&&int(v.best,size(id))&&int(v.last,v.best)&&validForm(v.form)&&int(v.count)&&v.count>0&&date(v.date))&&
   each(x.drafts,(id,v)=>tests.has(id)&&obj(v)&&Object.keys(v).length===2&&validForm(v.form)&&Array.isArray(v.answers)&&v.answers.length===size(id)&&v.answers.every(a=>Number.isInteger(a)&&a>=-1&&a<=3))&&
   each(x.papers,(k,t)=>level(k)&&typeof t==='string'&&!t.includes('\0')&&t.length<=524288&&bytes(t)<=524288)&&each(x.awarded,(k,v)=>level(k)&&date(v));
 }
 window.validIndependent=validate;
 window.combineIndependent=(incoming,local)=>{
   const out=clean();
   for(const section of ['read','papers','drafts','results','awarded'])out[section]={...incoming[section],...local[section]};
   for(const [id,r] of Object.entries(incoming.results)){
    const p=local.results[id];if(!p)continue;
    out.results[id]={...(p.date>=r.date?p:r),best:Math.max(p.best,r.best),count:Math.max(p.count,r.count)};
   }
   for(const [id,v] of Object.entries(incoming.awarded))if(local.awarded[id])out.awarded[id]=Math.min(v,local.awarded[id]);
   return out;
 };
 function baseline(f){
  return obj(f)&&f.version===1&&obj(f.marks)&&obj(f.results)&&(!window.validFourYears||window.validFourYears(f));
 }
 const complete=(n,f,s)=>{
   if(![1,2,3].includes(n)||!baseline(f)||!validate(s))return false;
   for(let i=1;i<=144;i++)if(f.marks['w'+i]!==true)return false;
   for(let i=1;i<=5;i++){
     const best=f.results[i]?.best, len=i===5?24:12;
     if(!int(best,len)||!pass(best,len))return false;
   }
   for(const e of tests.values())if(e.n<=n&&((e.read&&!s.read[e.id])||!pass(s.results[e.id]?.best||0,e.length)))return false;
   return true;
 };
 window.veymontEligible=n=>{
   try{return complete(Number(n),JSON.parse(localStorage.getItem(main)),JSON.parse(localStorage.getItem(key)))}catch{return false}
 };
 window.dispatchEvent(new Event('veymont-awards-ready'));
 const by=id=>document.getElementById(id),all=(s,p=document)=>Array.from(p.querySelectorAll(s));
 if(!by('four-year')&&!document.querySelector('[data-ia-next]'))return;
 const el=(type,t,url)=>{const node=document.createElement(type);node.textContent=t;if(url)node.href=url;return node};
 const action=(txt,fn,cl='text-button')=>{const b=el('button',txt);b.type='button';b.className=cl;b.onclick=fn;return b};
 const tell=t=>{const b=by('ia-message')||by('fm-status');if(b)b.textContent=t};
 let raw,baseRaw,f,s,blocked=false;
 function read(){
  try{
   raw=localStorage.getItem(key);baseRaw=localStorage.getItem(main);
   s=raw===null?clean():JSON.parse(raw);
   f=baseRaw===null?{version:1,term:0,marks:{},work:{},results:{},drafts:{}}:JSON.parse(baseRaw);
   if(!validate(s)||!baseline(f))throw Error();
   blocked=false;
  }catch{blocked=true;s=clean();f={marks:{},results:{}};tell('This device’s record is unavailable. Keep a separate copy. You can still study and use the exam feedback.')}
 }
 read();
 // Record the first day of eligibility at the last reading or examination,
 // even if the student waits until a later day to visit the transcript.
 function dateNewAwards(before,after,previous,updated){
  if(typeof window.validFourYears!=='function')return updated;
  let stamped=updated;
  for(const n of [1,2,3]){
   if(stamped.awarded[n]||!complete(n,after,updated)||complete(n,before,previous))continue;
   stamped={...stamped,awarded:{...stamped.awarded,[n]:Date.now()}};
  }
  return stamped;
 }
 window.addEventListener('veymont-four-updated',()=>{
   const before=f;
   read();
   if(blocked||!raw)return;
   const updated=dateNewAwards(before,f,s,s);
   if(updated!==s)persist(updated);
 });
 function persist(updated){
   if(blocked)return false;
   try{
    if(localStorage.getItem(key)!==raw){blocked=true;tell('This record changed in another tab. Save any writing as text and reload.');return false}
    if(!validate(updated))throw Error();
    if((updated.read!==s.read||updated.results!==s.results)&&localStorage.getItem(main)===baseRaw){
     updated=dateNewAwards(f,f,s,updated);
    }
    const notify=updated.read!==s.read||updated.awarded!==s.awarded;
    const value=JSON.stringify(updated);localStorage.setItem(key,value);s=updated;raw=value;tell('');
    if(notify)window.dispatchEvent(new Event('veymont:student-update'));
    return true;
   }catch{tell('Could not save. Check browser storage and download a separate copy of your work.');return false}
 }
 function store(section,id,val){
   const group={...s[section]};if(val===null)delete group[id];else group[id]=val;
   return persist({...s,[section]:group});
 }
 const examUrl=(id,form)=>root+'/check/'+id+(form!=null?'?form='+form:'');
 const successor=id=>s.drafts[id]?.form;
 const detail=(r,len)=>r?(pass(r.best,len)?'Passed':'Review needed')+' · Best '+r.best+'/'+len+' · Last '+r.last+'/'+len+' · '+r.count+(r.count===1?' attempt':' attempts'):'Not yet taken';
 const annual=i=>{
   const draft=Object.keys(f.drafts||{}).find(k=>+k[0]===i);
   return root+(i===5?'/final':'/'+i+'/exam')+(draft?'?form='+draft.slice(2):'');
 };
 function checklist(n){
  const list=[];
  if(n===1){
   for(let i=0;i<12;i++){
    const start=i*12+1,end=start+11,y=Math.floor(i/3)+1,t=i%3+1;
    let read=0,first=0;
    for(let k=start;k<=end;k++){if(f.marks['w'+k])read++;else if(!first)first=k}
    list.push({title:'Year '+y+' · Term '+t+' readings',text:read+'/12 weeks',ok:read===12,url:root+'/'+y+'/'+t+(first?'#week-'+first:'')});
    if(t===3)list.push({title:'Year '+y+' examination',text:detail(f.results[y],12),ok:pass(f.results[y]?.best||0,12),url:annual(y)});
   }
  }
  for(const x of tests.values()){
   if(x.n!==n)continue;
   if(x.read)list.push({title:x.label+' · Study',text:s.read[x.id]?'Studied':'Study pending',ok:!!s.read[x.id],url:root+'/study/'+x.id});
   const r=s.results[x.id];
   list.push({title:x.label+(x.id.startsWith('final')?'':' · Exam'),text:detail(r,x.length),ok:pass(r?.best||0,x.length),url:!r&&!s.drafts[x.id]&&x.id.startsWith('dept-')?root+'/study/'+x.id:examUrl(x.id,successor(x.id))});
  }
  if(n===1)list.push({title:'Comprehensive examination',text:detail(f.results[5],24),ok:pass(f.results[5]?.best||0,24),url:annual(5)});
  return list;
 }
 const dateLabel=d=>new Date(d).toLocaleDateString('en-US',{day:'numeric',month:'long',year:'numeric'});
 function award(box,n,checks){
   const earned=typeof window.validFourYears==='function'&&complete(n,f,s),outstanding=checks.filter(x=>!x.ok);
   const lines=document.querySelector('[data-ia-lines="'+n+'"]');
   lines.replaceChildren(...checks.map(x=>{
    const line=document.createElement('li');line.append(el('a',x.title,x.url),el('span',x.text));
    if(x.ok)line.className='ia-passed';return line;
   }));
   box.replaceChildren();
   if(typeof window.validFourYears!=='function'){box.append(el('p','The school record could not load. Reload the page to check your diploma.'));return}
   if(!earned){
     box.append(el('p',outstanding.length+' remaining at this level.'+(n>1&&!complete(n-1,f,s)?' Earn Level '+numbers[n-1]+' first.':'')));
     const item=outstanding[0];
     const next=el('a',item?'Continue · '+item.title:'View earlier requirements',item?.url||'#level-'+(n-1));next.className='ia-actions';box.append(next);
     return;
   }
   if(!s.awarded[n]&&!store('awarded',n,Date.now())){box.append(el('p','Requirements met. Reopen with writable storage to date your diploma.'));return}
   box.append(el('p','Completed · '+dateLabel(s.awarded[n])));
   const controls=el('div','');controls.className='ia-actions';
   const label=el('label','Name to print (optional)'),input=el('input','');
   input.maxLength=76;input.type='text';input.autocomplete='off';input.placeholder='Independent scholar';
   label.append(input);controls.append(label);
   const stamp=s.awarded[n];
   const options=el('div','');options.className='actions';
   const preview=el('div','');preview.className='ia-diploma-preview';preview.hidden=true;
   const status=el('p','');status.className='small';status.setAttribute('role','status');
   const name=()=>input.value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim()||'Independent scholar';
   const eligible=()=>{
    try{
     return typeof window.validFourYears==='function'&&window.veymontEligible(n)&&
      JSON.parse(localStorage.getItem(key))?.awarded?.[n]===stamp;
    }catch{return false}
   };
   let busy=false;
   const issue=async type=>{
    if(!eligible()){tell('Requirements changed. Reopen your transcript to check.');return}
    if(busy)return;
    if(type==='preview'&&!preview.hidden){hide();return}
    const chosen=name();
    busy=true;status.textContent='Preparing your diploma…';
    for(const button of options.children)button.disabled=true;
    try{
     await drawAward(type,n,chosen,stamp,preview,()=>eligible()&&chosen===name());
     status.textContent='';
     if(type==='preview')show.textContent='Hide preview';
    }catch{
     status.textContent=eligible()?'Could not prepare the diploma. Check your name and connection, then retry.':'Your record changed. Reopen your transcript to check.';
    }finally{
     busy=false;
     for(const button of options.children)button.disabled=false;
    }
   };
   function hide(){preview.hidden=true;preview.replaceChildren();show.textContent='Preview diploma'}
   const show=action('Preview diploma',()=>issue('preview'));
   input.oninput=hide;
   input.onfocus=()=>{if(eligible())plate(n).catch(()=>{})};
   options.append(action('Download diploma PDF',()=>issue('pdf'),'primary'),action('Print diploma',()=>issue('print')),show);
   controls.append(options,status,preview);
   if(location.hostname==='veymont.io'||location.hostname.endsWith('.veymont.io')||location.hostname.endsWith('.site')||location.protocol==='https:'){
     controls.append(el('a','Offer a paper for publication', '/reading-room/submit?level='+n));
   }else{
     controls.append(el('p','For optional publication, restore a private notebook backup on the online school.'),el('a','Scholars’ Reading Room','https://veymont.io/reading-room'));
   }
   box.append(controls);
 }
 function refresh(){
  const lists=[null,...[1,2,3].map(checklist)];
  for(const e of all('[data-ia-result]'))e.textContent=detail(s.results[e.dataset.iaResult],size(e.dataset.iaResult));
  for(const e of all('[data-ia-read]'))e.textContent=s.read[e.dataset.iaRead]?'Studied':'Study pending';
  for(const e of all('[data-ia-link]'))e.href=examUrl(e.dataset.iaLink,successor(e.dataset.iaLink));
  for(const e of all('[data-ia-progress]')){
   const items=lists[+e.dataset.iaProgress];
   e.textContent=items.filter(x=>x.ok).length+' of '+items.length+' requirements complete';
  }
  for(const e of all('[data-ia-next]')){
   const specific=+e.dataset.iaNext;
   const pending=(specific?lists[specific]:lists.slice(1).flat()).find(x=>!x.ok);
   e.href=pending?.url||root+'/awards';
   e.textContent=pending?(raw||baseRaw?'Continue · '+pending.title:'Begin · '+pending.title):'View my diplomas';
  }
  for(const e of all('[data-ia-award]'))award(e,+e.dataset.iaAward,lists[+e.dataset.iaAward]);
 }
 refresh();
 const draft=by('ia-paper');let dirty=false;
 function recheck(){
  if(localStorage.getItem(key)===raw&&localStorage.getItem(main)===baseRaw)return;
  if(dirty||by('ia-exam')){tell('Your study record changed elsewhere. Save any private writing, then reload.');return}
  read();refresh();
  if(draft)draft.value=s.papers[draft.dataset.level]||'';
  for(const e of all('[data-ia-done]'))e.checked=!!s.read[e.dataset.iaDone];
 }
 window.addEventListener('veymont:student-sync',()=>{
  if(blocked)return;
  try{
   const updated=localStorage.getItem(key);
   if(updated===raw&&localStorage.getItem(main)===baseRaw)return;
   const after=updated===null?clean():JSON.parse(updated);
   if(!validate(after)||['papers','drafts'].some(k=>JSON.stringify(after[k])!==JSON.stringify(s[k]))){
    recheck();return;
   }
   // Do not reinitialize the paper field or exam. They may be in use.
   read();refresh();
   for(const e of all('[data-ia-done]'))e.checked=!!s.read[e.dataset.iaDone];
  }catch{tell('Check the updated record before saving more work.')}
 });
 window.addEventListener('storage',e=>{if(!e.key||e.key===key||e.key===main)recheck()});
 window.addEventListener('pageshow',e=>{if(e.persisted&&!blocked)recheck()});
 for(const e of all('[data-ia-done]')){
   const id=e.dataset.iaDone;e.checked=!!s.read[id];
   e.onchange=()=>{if(store('read',id,e.checked?true:null))refresh();else e.checked=!e.checked};
 }
 if(by('ia-clear'))by('ia-clear').onclick=()=>{
  if(!confirm('Remove independent marks, scores, exam history, awards and optional papers from this browser? Your four-year work stays. Synced marks can return when diploma sync is on. Save a notebook backup first.'))return;
  try{
   if(blocked||localStorage.getItem(key)!==raw){tell('Reload to check the current record before clearing.');return}
   window.veymontClearProgram(key,raw);location.reload();
  }catch{tell('Unable to clear this browser’s record. Check the student portal and browser storage before trying again.')}
 };
 if(by('ia-transcript'))by('ia-transcript').onclick=()=>{
   const closed=all('.ia-sheet:not([open])');closed.forEach(d=>d.open=true);
   window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false),{once:true});window.print();
 };
 function download(blob,name){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 }
 if(draft){
   const id=draft.dataset.level,note=by('ia-paper-note'),counter=by('ia-size');
   draft.value=s.papers[id]||'';
   function count(){counter.textContent=(draft.value.match(/\S+/g)||[]).length.toLocaleString()+' words · '+bytes(draft.value).toLocaleString()+' of 524,288 bytes'}
   function savePaper(){
    if(bytes(draft.value)>524288){note.textContent='Over 512 KiB. Download the text, then shorten it before saving.';return}
    const ok=store('papers',id,draft.value||null);dirty=!ok;
    note.textContent=ok?'Saved privately on this device.':'Could not save. Download the text to keep your copy.';
   }
   count();let saveTimer;
   draft.oninput=()=>{count();dirty=true;clearTimeout(saveTimer);note.textContent='Unsaved changes';saveTimer=setTimeout(savePaper,650)};
   draft.onblur=()=>{clearTimeout(saveTimer);if(dirty)savePaper()};
   window.addEventListener('pagehide',()=>{if(dirty)savePaper()});
   by('ia-save').onclick=savePaper;
   by('ia-export').onclick=()=>{
    if(!draft.value.trim()){note.textContent='The manuscript is empty.';return}
    download(new Blob([draft.value],{type:'text/plain;charset=utf-8'}),'Veymont-Level-'+id+'-paper.txt');
   };
 }

 // Only marked specimens are static files. Personalize a fresh sheet in memory,
 // using the original ivory stock to replace the example's name, date and legend.
 const loadedPlates=new Map();
 function plate(n){
  if(!loadedPlates.has(n)){
   const image=new Image();
   image.src='/diplomas/level-'+n+'.jpg';
   const font=document.fonts?.load('110px VeymontDiploma').catch(()=>[]);
   loadedPlates.set(n,Promise.all([image.decode(),font]).then(()=>{
    if(image.naturalWidth!==1427||image.naturalHeight!==1102)throw Error('Incorrect diploma edition');
    return image;
   }).catch(error=>{loadedPlates.delete(n);throw error}));
  }
  return loadedPlates.get(n);
 }
 function renderDiploma(image,n,name,dateText,scale){
  const canvas=document.createElement('canvas');
  canvas.width=1427*scale;canvas.height=1102*scale;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',titles[n]+' · '+name+' · '+dateText+' · Veymont independent study');
  const g=canvas.getContext('2d',{alpha:false});
  g.scale(scale,scale);
  g.imageSmoothingQuality='high';
  g.drawImage(image,0,0);
  function paper(x,y,w,h){
   for(let left=0;left<w;left+=100)for(let top=0;top<h;top+=174){
    const width=Math.min(100,w-left),height=Math.min(174,h-top);
    g.drawImage(image,560,835,width,height,x+left,y+top,width,height);
   }
  }
  // Preserve the descenders on “This certifies that” between the calligraphic capitals.
  paper(140,328,403,192);paper(543,344,334,176);paper(877,328,410,192);
  paper(213,914,322,45);
  paper(304,1029,812,31);
  // Recenter the original curriculum and nondegree legend without the specimen label.
  g.drawImage(image,509,1030,597,28,415,1030,597,28);

  // Size by ink extents, including swashes, diacritics and script-specific overhang.
  function centered(value,cx,cy,maxW,maxH,px,face){
   g.font=face(px);
   const m=g.measureText(value);
   const left=m.actualBoundingBoxLeft||0,right=m.actualBoundingBoxRight||m.width;
   const top=m.actualBoundingBoxAscent||px*.78,bottom=m.actualBoundingBoxDescent||0;
   const factor=Math.min(1,maxW/(left+right),maxH/(top+bottom));
   g.save();g.translate(cx,cy);g.scale(factor,factor);
   g.fillText(value,(left-right)/2,(top-bottom)/2);
   g.restore();
  }
  g.fillStyle='#28140f';
  centered(name,713.5,431,1110,158,143,px=>px+'px VeymontDiploma, "Apple Chancery", Georgia, serif');
  centered(dateText,374,935,316,34,33,px=>'italic '+px+'px Georgia, "Times New Roman", serif');
  return canvas;
 }
 let removeSheet;
 function printSheet(canvas){
  removeSheet?.();
  canvas.id='ia-certificate';
  document.body.append(canvas);document.body.classList.add('ia-printing');
  function cleanup(){
   canvas.remove();document.body.classList.remove('ia-printing');
   window.removeEventListener('afterprint',cleanup);removeSheet=null;
  }
  removeSheet=cleanup;
  window.addEventListener('afterprint',cleanup);
  try{window.print()}catch(error){cleanup();throw error}
 }
 async function drawAward(kind,n,name,stamp,preview,current){
  const image=await plate(n);
  if(!current())throw Error('Record changed');
  const canvas=renderDiploma(image,n,name,dateLabel(stamp),kind==='preview'?1:2);
  if(kind==='preview'){
   preview.replaceChildren(canvas);preview.hidden=false;return;
  }
  if(kind==='print'){printSheet(canvas);return}
  const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
  if(!jpeg||!current())throw Error('PDF unavailable');
  const parts=[],offsets=[0];let offset=0;
  function add(chunk){const data=typeof chunk==='string'?new TextEncoder().encode(chunk):chunk;parts.push(data);offset+=data.size??data.length}
  function object(line){offsets.push(offset);add((offsets.length-1)+' 0 obj\n'+line)}
  add('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /XObject << /Sheet 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');
  object('<< /Type /XObject /Subtype /Image /Width ' +canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size+' >>\nstream\n');add(jpeg);add('\nendstream\nendobj\n');
  const draw='q 774 0 0 597.54 9 7.23 cm /Sheet Do Q\n';
  object('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream\nendobj\n');
  const start=offset;add('xref\n0 6\n0000000000 65535 f \n');
  offsets.slice(1).forEach(v=>add(String(v).padStart(10,'0')+' 00000 n \n'));
  add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  download(new Blob(parts,{type:'application/pdf'}),'Veymont-Level-'+numbers[n]+'-Diploma.pdf');
 }
 const exam=by('ia-exam');
 if(!exam)return;
 const id=exam.dataset.id,index=+exam.dataset.form,fields=all('fieldset',exam);
 const button=exam.querySelector('button'),result=by('ia-result');
 const pending=s.drafts[id],answers=pending?.form===index?pending.answers.slice():fields.map(()=>-1);
 function count(){by('ia-count').textContent=answers.filter(v=>v!==-1).length+' of '+fields.length+' answered'}
 function restart(){
  if(s.drafts[id]&&!confirm('Start over at question one? Your unfinished answers for this exam will be cleared. Recorded scores stay.'))return;
  if(s.drafts[id]&&!store('drafts',id,null))return;
  const next=1000001+Math.floor(Math.random()*999999);
  location.assign(examUrl(id,next===index?(next===1999999?1000001:next+1):next));
 }
 const reset=by('ia-restart');reset.onclick=restart;
 if(pending&&pending.form!==index){
   if(!location.search){location.replace(examUrl(id,pending.form));return}
   const alert=el('p','An unfinished attempt is saved. ');alert.append(el('a','Resume that attempt',examUrl(id,pending.form)),document.createTextNode(' or start over above.'));
   exam.before(alert);exam.hidden=true;return;
 }
 fields.forEach((field,n)=>{
  for(const radio of all('input',field)){
    radio.checked=answers[n]===+radio.value;
    radio.onchange=()=>{answers[n]=+radio.value;count();store('drafts',id,{form:index,answers:answers.slice()})};
  }
 });
 count();
 exam.onsubmit=async e=>{
   e.preventDefault();
   if(button.disabled||answers.includes(-1))return;
   button.disabled=reset.disabled=true;fields.forEach(f=>f.disabled=true);
   button.textContent='Marking…';
   try{
    const response=await fetch('/school/examination',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({study:id,form:index,answers})});
    if(!response.ok)throw Error();
    const r=await response.json();
    if(r.total!==size(id)||r.review.length!==r.total||!int(r.score,r.total)||r.passed!==pass(r.score,r.total))throw Error();
    let first=0;
    r.review.forEach((item,i)=>{
      const field=fields[i],feedback=field.querySelector('.fm-feedback');field.id='q-'+(i+1);
      feedback.hidden=false;
      if(!item.ok){feedback.classList.add('fm-missed');if(!first)first=i+1}
      feedback.replaceChildren(el('strong',item.ok?'Correct':'Review · '+item.answer),el('p',item.why),el('a',item.title,item.unit));
    });
    const prev=s.results[id],best=Math.max(prev?.best||0,r.score);
    const next={...s,drafts:{...s.drafts},results:{...s.results,[id]:{best,last:r.score,count:(prev?.count||0)+1,form:index,date:Date.now()}}};
    delete next.drafts[id];
    const saved=persist(next);
    if(saved&&!window.veymontRecordExam?.({id,form:index,date:next.results[id].date,score:r.score,total:r.total,
      missed:[...new Set(r.review.filter(q=>!q.ok).map(q=>q.study))]}))window.dispatchEvent(new Event('veymont:student-update'));
    button.hidden=true;reset.disabled=false;result.hidden=false;
    result.replaceChildren(el('h2',r.score+' of '+r.total+' · '+(r.passed?'Passed':'Review needed')),el('p',saved?'Recorded. Your best score is '+best+' of '+r.total+'.':'Unable to save. Copy this result and check your browser storage.'),el('a',first?'See first missed question':'Read the explanations','#q-'+(first||1)));
    const actions=el('div','');actions.className='actions';
    const nextStep=checklist(tests.get(id).n).find(x=>!x.ok);
    actions.append(action('Retake from the beginning',restart,'primary'),el('a','My diplomas',root+'/awards'));
    if(nextStep&&saved&&pass(best,r.total))actions.append(el('a','Continue · '+nextStep.title,nextStep.url));
    if(first)window.veymontReviewPlan?.(result,r);
    result.append(actions);refresh();result.focus();
   }catch{
    button.disabled=reset.disabled=false;button.textContent='Try marking again';fields.forEach(f=>f.disabled=false);
    result.hidden=false;result.textContent='Marking failed. Your choices remain here. Try again when connected to the school.';result.focus();
   }
 };
})();
