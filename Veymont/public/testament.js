// Reuse the school's numerical progress ledger. Drafts belong to journal.js.
(function(){
 'use strict';
 const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const key='veymont-academics',root='/new-testament/';
 let marks={},blocked=false,days=[];
 const routes=$('[data-routes]');
 if(routes)JSON.parse(routes.dataset.routes).forEach(([id,name,count])=>{
  for(let c=1;c<=count;c++)days.push([id+'/'+c,name+' '+c]);
 });
 const finder=$('[data-finder]');
 if(finder){
  const ranges=JSON.parse(finder.dataset.finder),catalog=JSON.parse(routes.dataset.routes);
  const book=finder.elements.book,chapter=finder.elements.chapter,verse=finder.elements.verse;
  function fill(select,size){
   select.replaceChildren();
   for(let k=1;k<=size;k++)select.add(new Option(String(k),String(k)));
  }
  function setVerses(){fill(verse,ranges[+book.value][+chapter.value-1][2])}
  function setChapters(){fill(chapter,ranges[+book.value].length);setVerses()}
  book.onchange=()=>{setChapters();destination()};chapter.onchange=()=>{setVerses();destination()};verse.onchange=destination;
  setChapters();finder.hidden=false;
  function destination(){
   const i=+book.value,c=+chapter.value,v=+verse.value;
   const d=ranges[i][c-1].findIndex(z=>v<=z)+1;
   const id=catalog[i][0],note=finder.querySelector('[data-commentary]');
   finder.querySelector('a').href=root+id+'/'+c+'/'+d+'#v'+v;
   const available=!!$('#nt-note-'+id+'-'+c);
   note.href='/bible/'+id+'/'+c+(available?'#comment-':'#v')+v;
   note.textContent=available?'Read commentary':'Read in Bible';
   note.hidden=false;
  }
  destination();
 }
 function locate(){
  if(!/^#v[1-9][0-9]*$/.test(location.hash))return;
  const line=document.getElementById(location.hash.slice(1));
  if(!line?.classList.contains('nt-verse'))return;
  line.open=true;line.scrollIntoView({block:'center'});
 }
 locate();window.addEventListener('hashchange',locate);
 function trouble(){
  blocked=true;
  const notice=$('#storage');
  notice.hidden=false;
  notice.textContent='Progress could not be saved here. You can keep studying. Download your writing before leaving.';
 }
 function read(){
  const value=JSON.parse(localStorage.getItem(key)||'{}');
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid progress');
  return value;
 }
 function update(values){
  try{
   const latest=read();
   for(const [k,n] of Object.entries(values))latest[k]=Math.max(latest[k]||0,n);
   localStorage.setItem(key,JSON.stringify(latest));
   blocked=false;marks=latest;
  }catch{trouble();return false}
  render();
  return true;
 }
 function range(a,z){
  let count=0,next;
  for(let n=a;n<=z;n++)for(let d=1;d<=5;d++){
   if(marks['t'+n+'-'+d])count++;
   else if(!next)next=[n,d];
  }
  return {count,next,max:(z-a+1)*5};
 }
 const exam=$('[data-exam]'),button=$('[data-complete]');
 const dayNames=['First reading','Second reading','Third reading','Right division','Examination'];
 function render(){
  const plan=range(1,260),reports=all('[data-nt-report],#nt-record');
  const count=re=>Object.keys(marks).filter(k=>re.test(k)).length;
  for(const el of reports)el.textContent=plan.count+' of 1,300 days complete · '+count(/^t\d+-5$/)+' of 260 exams passed · '+count(/^b\d+-1$/)+' of 27 book seminars · '+count(/^d\d+-1$/)+' of 14 doctrine seminars · '+count(/^b\d+-2$/)+' of 27 papers reviewed';
  all('[data-scope]').forEach(box=>{
   const [a,z]=box.dataset.scope.split(':').map(Number),r=range(a,z);
   const link=box.querySelector('a'),title=box.querySelector('.nt-where');
   box.querySelector('progress').value=r.count;
   box.querySelector('.nt-total').textContent=r.count.toLocaleString('en-US')+' of '+r.max.toLocaleString('en-US')+' days complete';
   if(!r.next){
    title.textContent='Daily lessons complete';
    link.href=root+'plan';link.textContent='Review the plan';
   }else{
    const [week,day]=r.next;
    title.textContent=days[week-1][1]+' · '+dayNames[day-1];
    link.href=root+days[week-1][0]+'/'+day;
    link.textContent=r.count?'Continue study':'Begin study';
   }
  });
  all('[data-mark]').forEach(el=>{
   const k=el.dataset.mark;
   let done=!!marks[k],label=done?'Complete':'';
   if(k.startsWith('range:')){
    const [,a,len]=k.split(':').map(Number),r=range(a,a+len-1);
    done=!r.next;
    label=done?'Complete':r.count+'/'+r.max+' days';
   }
   if(el.matches('a')){
    if(!el.dataset.name)el.dataset.name=el.getAttribute('aria-label');
    el.setAttribute('aria-label',el.dataset.name+(label?', '+label:''));
   }else el.textContent=label;
   el.classList.toggle('nt-done',done);
  });
  if(button){
   const k=button.dataset.complete;
   button.disabled=!!marks[k];
   button.textContent=marks[k]?'Complete':k.startsWith('b')&&k.endsWith('-2')?'Record paper review':'Mark complete';
  }
  if(exam){
   const score=marks['t'+exam.dataset.exam+'-17']||0;
   $('.nt-best').textContent=score?'Best score · '+score+'/5'+(score>=4?' · Passed':''):'';
  }
 }
 window.testamentRecord=()=>{
  const total=re=>Object.keys(marks).filter(k=>re.test(k)).length;
  if(!total(/^[tbd]\d+-/))return [];
  const examPoints=Object.entries(marks).reduce((sum,[key,value])=>sum+(/^t\d+-17$/.test(key)?value:0),0);
  return [['New Testament studies',range(1,260).count+' / 1300',examPoints+' / 1300',total(/^b\d+-2$/)+' / 27'],
   ['New Testament seminars',total(/^b\d+-1$/)+' / 27','—','—'],
   ['Advanced doctrine',total(/^d\d+-1$/)+' / 14','—','—']];
 };
 function refresh(){
  try{marks=read()}catch{trouble()}
  render();
 }
 refresh();
 window.addEventListener('storage',e=>{if(!e.key||e.key===key)refresh()});
 window.addEventListener('pageshow',refresh);
 if($('.nt-year')){
  const n=range(1,260).next?.[0]||1;
  $('details[data-year="'+Math.ceil(n/52)+'"]').open=true;
 }
 if(button)button.addEventListener('click',()=>{
  const msg=$('.nt-msg');
  if(update({[button.dataset.complete]:1}))msg.textContent='Completion saved. You can review this study at any time.';
  else msg.textContent='Unable to save this mark.';
 });
 if(exam){
  const status=exam.querySelector('.nt-msg'),questions=all('.nt-exam fieldset');
  exam.onsubmit=e=>{
   e.preventDefault();
   let score=0;
   for(const q of questions){
    const selected=q.querySelector(':checked');
    if(!selected){q.querySelector('input').focus();return}
    const right=selected.value===q.dataset.answer,feedback=q.querySelector('.nt-feedback');
    feedback.hidden=false;feedback.querySelector('b').textContent=right?'Correct.':'Review this answer.';
    feedback.classList.toggle('nt-review',!right);
    if(right)score++;
   }
   const id='t'+exam.dataset.exam+'-';
   if(score)update({[id+'17']:score,...(score>=4?{[id+'5']:1}:{})});
   status.textContent=score+'/5. '+(score>=4?'Passed. Continue with the pastoral case.':'Read the explanations above and try again.')+(blocked?' Score not saved.':'');
   status.focus();
  };
  exam.onreset=exam.onchange=()=>{status.textContent='';all('.nt-feedback').forEach(el=>{el.hidden=true})};
 }
 for(const button of all('[data-ref]'))button.onclick=()=>{
  const field=$('#study-text');
  if(!field||field.disabled)return;
  const pos=field.value.length;
  const text=(pos?'\n':'')+button.dataset.ref+' — ';
  if(pos+text.length>field.maxLength){$('#study-status').textContent='Your note is full. Download a copy before shortening it.';return}
  field.setRangeText(text,pos,pos,'end');
  field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
 };
 const print=$('[data-print]'),save=$('[data-save]');
 if(print)print.onclick=()=>window.print();
 if(save)save.onclick=()=>{
  const text=[document.title,$('#study-text').value,$('#open-question').value].join('\n\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  link.download='Veymont-'+$('[data-writing]').dataset.writing+'.txt';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 };
 const audio=$('.nt-audio audio');
 if(!audio)return;
 const {tracks,verses}=JSON.parse(audio.dataset.program);
 const stop=$('[data-stop]'),status=$('.nt-audio [role=status]');
 const places=window.VeymontResume;
 // Use time within the selected passage. A passage may span several files
 // whose timestamps restart or skip a gap between two readers.
 const readings=all('[data-play]').map(button=>{
  const [first,last=first]=button.dataset.play.split('-').map(Number);
  const parts=[];
  let duration=0;
  for(let v=first;v<=last;){
   const [start,,i]=verses[v-1];
   let endVerse=v;
   while(endVerse<last&&verses[endVerse][2]===i&&verses[endVerse][0]-verses[endVerse-1][1]<2)endVerse++;
   const end=verses[endVerse-1][1];
   parts.push({first:v,endVerse,start,end,url:tracks[i].url,offset:duration});
   duration+=end-start;
   v=endVerse+1;
  }
  const single=!button.dataset.play.includes('-');
  const item={button,parts,duration,single,first,label:button.textContent,key:'nt:'+location.pathname+':'+button.dataset.play};
  button.onclick=()=>begin(item,false);
  if(places){
   const restart=document.createElement('button');
   restart.type='button';restart.textContent='Start over';restart.hidden=true;
   restart.onclick=()=>begin(item,true);
   button.after(restart);item.restart=restart;
  }
  return item;
 });
 let active=null,timer;
 function saved(item){
  const time=places?.read(item.key)?.time;
  return Number.isFinite(time)&&time>0&&time<item.duration-.06?time:0;
 }
 function refreshButton(item){
  if(!places)return;
  const time=saved(item);
  item.restart.hidden=!time;
  item.button.textContent=time?(item.single?'Resume verse '+item.first:'Resume passage')+' · '+places.clock(time):item.label;
 }
 function refreshButtons(){
  for(const item of readings)if(active?.item!==item)refreshButton(item);
 }
 function checkpoint(force){
  if(!places||!active||audio.seeking)return;
  const {item,part,start}=active,now=audio.currentTime;
  if(!Number.isFinite(now)||now<=start||now>=part.end)return;
  const time=part.offset+(now-part.start);
  if(time===active.saved||(!force&&time-active.saved<2))return;
  const href=location.pathname+(item.single?'#v'+item.first:'#nt-listening');
  places.save(item.key,time,item.duration,document.title.split('|')[0].trim()+' · '+item.label,{href});
  active.saved=time;
 }
 function highlight(v){
  all('.nt-speaking').forEach(el=>el.classList.remove('nt-speaking'));
  if(v){$('#v'+v).classList.add('nt-speaking');status.textContent='Verse '+v}
 }
 function halt(text='',finished=false){
  const item=active?.item;
  if(item){
   if(!finished)checkpoint(true);
   else if(places?.enabled(item.key))places.clear(item.key);
  }
  clearTimeout(timer);active=null;audio.pause();stop.hidden=true;
  status.textContent=text;highlight(0);
  if(item)refreshButton(item);
 }
 function failed(){halt('Recording unavailable. Try again, or use the full chapter reader.')}
 function advance(){
  if(!active)return;
  const {item,index}=active;
  if(index+1<item.parts.length)play(item,index+1,0);
  else halt('Finished.',true);
 }
 function tick(){
  clearTimeout(timer);
  if(!active||audio.seeking||!audio.readyState)return;
  const now=audio.currentTime;
  if(now>=active.part.end-.018)return advance();
  if(audio.paused)return;
  while(active.v<active.part.endVerse&&now>=verses[active.v][0])highlight(++active.v);
  checkpoint(false);
  timer=setTimeout(tick,Math.max(12,Math.min(150,(active.part.end-now)*1000)));
 }
 function begin(item,restart){
  halt();
  if(restart)places.clear(item.key);
  const time=restart?0:saved(item);
  let index=0;
  while(index+1<item.parts.length&&item.parts[index+1].offset<=time)index++;
  item.button.textContent=item.label;
  if(item.restart)item.restart.hidden=true;
  play(item,index,time-item.parts[index].offset);
 }
 function play(item,index,elapsed){
  const part=item.parts[index],start=part.start+elapsed;
  let v=part.first;
  while(v<part.endVerse&&start>=verses[v][0])v++;
  const run={item,index,part,v,start,saved:part.offset+elapsed};
  active=run;stop.hidden=false;highlight(v);
  const src=part.url+'#t='+start+','+part.end;
  if(audio.src!==src||audio.error)audio.src=src;
  try{audio.currentTime=start}catch{/* Retry on metadata for mobile playback. */}
  try{audio.play()?.catch(()=>{if(run===active)failed()})}catch{failed()}
 }
 audio.onloadedmetadata=()=>{
  if(!active)return;
  try{if(Math.abs(audio.currentTime-active.start)>.2)audio.currentTime=active.start}catch{failed()}
 };
 audio.onplaying=audio.ontimeupdate=audio.onseeked=tick;
 audio.onpause=()=>{
  if(!active||!audio.paused||audio.ended)return;
  if(audio.currentTime>=active.part.end-.06)advance();
  else halt('Paused.');
 };
 audio.onended=()=>{if(active&&audio.ended)advance()};
 audio.onerror=()=>{if(active)failed()};
 stop.onclick=()=>halt('Stopped.');
 window.addEventListener('pagehide',()=>halt());
 if(places){
  $('.nt-audio').id='nt-listening';
  refreshButtons();
  window.addEventListener('pageshow',refreshButtons);
  window.addEventListener('storage',refreshButtons);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint(true);else refreshButtons()});
 }
})();
