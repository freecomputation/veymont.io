// A bookmark is a place, never a completion, a grade, or a notebook entry.
// Separate storage keys prevent two open items from overwriting each other.
(function(){
 'use strict';
 const prefix='vm-position:',off='vm-positions-off',record='veymont-record',max=200;
 const by=id=>document.getElementById(id);
 const group=key=>/^(bible|local|nt|clip|desk-audio):/.test(key)?'audio':key.startsWith('film:')?'film':'';
 const groupOff=kind=>off+'-'+kind;
 const validKey=key=>typeof key==='string'&&/^[a-z-]+:.{1,420}$/.test(key);
 const validTime=t=>Number.isFinite(t)&&t>=0&&t<=1e8;
 function paused(){
  const raw=localStorage.getItem(record);
  return raw!==null&&JSON.parse(raw)?.paused!==false;
 }
 function enabled(key=''){
  try{return !localStorage.getItem(off)&&!paused()&&(!group(key)||!localStorage.getItem(groupOff(group(key))))}
  catch{return false}
 }
 // Only link to same-origin study material. Never save a search or a credential.
 function link(path){
  if(typeof path!=='string'||path.length>480||!/^\/[a-z0-9][a-z0-9_./-]*(?:\?(?:paragraph=p-\d+|offset=\d+|leaf=\d+|book=[a-z0-9-]+&chapter=\d+))?(?:#[\w/-]+)?$/i.test(path)||path.includes('..'))return '';
  if(/^\/(?:api|join|my-account|login|register|sign-|admin|account|fellowship|writing|notebook|sermons(?:\/|$))\b/.test(path))return '';
  return path;
 }
 function entry(key){
  try{
   const x=JSON.parse(localStorage.getItem(prefix+key));
   if(validKey(key)&&x&&validTime(x.time)&&validTime(x.duration)&&Number.isFinite(x.updated)&&typeof x.title==='string'&&link(x.href))return x;
  }catch{/* Isolate a damaged bookmark. */}
  return null;
 }
 function read(key){return enabled(key)?entry(key):null}
 function keys(){
  const names=[];
  for(let i=0;i<localStorage.length;i++){
   const name=localStorage.key(i);
   if(name?.startsWith(prefix))names.push(name.slice(prefix.length));
  }
  return names
 }
 function list(){
  try{return keys().map(key=>({key,item:entry(key)})).filter(x=>x.item).sort((a,b)=>b.item.updated-a.item.updated)}
  catch{return []}
 }
 function clear(key){
  if(!validKey(key))return false;
  try{
   const existed=localStorage.getItem(prefix+key)!==null;
   localStorage.removeItem(prefix+key);
   if(existed)window.VeymontPositionChange?.(key);
   return true
  }catch{return false}
 }
 function save(key,time,duration=0,title,extra={}){
  if(!enabled(key)||!validKey(key)||!validTime(time))return false;
  const href=link(extra.href||location.pathname);
  if(!href)return false;
  const data={...extra,time,duration:validTime(duration)?duration:0,href,updated:Date.now(),
   title:String(title||document.title.split('|')[0]).replace(/\s*\| (?:Veymont|King James Version).*$/,'').trim().slice(0,160)};
  try{
   if(!localStorage.getItem(prefix+key)&&keys().length>=max){
    for(const row of list().slice(max-1))localStorage.removeItem(prefix+row.key);
   }
   localStorage.setItem(prefix+key,JSON.stringify(data));return true;
  }catch{return false}
 }
 function clock(t){
  const hours=Math.floor(t/3600),m=Math.floor(t/60)%60,s=Math.floor(t%60),pad=x=>String(x).padStart(2,'0');
  return (hours?hours+':'+pad(m):m)+':'+pad(s)
 }
 function stored(kind,id){
  try{return JSON.parse(localStorage.getItem('veymont-'+kind+'-places'))?.[id]}catch{return 0}
 }
 function legacyScenes(){
  const names=[];
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(/^veymont-lecture-[a-z-]+$/.test(k)&&/^\d+$/.test(localStorage.getItem(k)))names.push(k);
  }
  return names
 }
 function erase(kind){
  if(!kind)legacyScenes().forEach(k=>localStorage.removeItem(k));
  keys().filter(key=>!kind||group(key)===kind).forEach(key=>localStorage.removeItem(prefix+key));
  for(const name of kind?[kind]:['audio','film'])localStorage.removeItem('veymont-'+name+'-places');
  window.VeymontPositionChange?.(null,kind)
 }
 function preference(kind,update){
  const input=by(kind+'-remember');
  if(!input)return;
  const panel=by(kind==='audio'?'audio-controls':'film-places');
  panel.hidden=false;
  function show(){
   try{
    input.checked=!localStorage.getItem(groupOff(kind))&&!localStorage.getItem(off);
    input.disabled=!!localStorage.getItem(off)||paused();
   }catch{input.disabled=true;input.checked=false}
   update();
  }
  input.onchange=()=>{
   try{
    if(input.checked)localStorage.removeItem(groupOff(kind));
    else{localStorage.setItem(groupOff(kind),'1');erase(kind)}
   }catch{/* Show the actual preference below. */}
   show()
  };
  window.addEventListener('storage',show);
  window.addEventListener('pageshow',show);
  window.addEventListener('veymont:places',show);
  show()
 }
 function forgetOld(kind,id){
  try{
   const name='veymont-'+kind+'-places',old=JSON.parse(localStorage.getItem(name));
   if(!old||!(id in old))return;
   delete old[id];localStorage.setItem(name,JSON.stringify(old));
  }catch{/* Old storage may be unavailable. */}
 }
 function flushPlayer(player){for(const row of players)if(row.player===player)row.flush()}
 window.VeymontResume={read,save,clear,enabled,clock,preference,stored,forgetOld,flushPlayer};

 function summary(key,x){
  if(key.startsWith('reading:')){
   const n=x.verse||(/^v\d+$/.test(x.anchor)?x.anchor.slice(1):'');
   return n?'Verse '+n:'Reading'
  }
  if(key.startsWith('lecture:'))return 'Scene '+x.time;
  if(key.startsWith('desk-voice:'))return (key.includes('#read/')?'Verse ':'Sentence ')+x.time;
  if(key.startsWith('local:'))return 'Reopen file · '+clock(x.time);
  if(key.startsWith('bible:'))return 'Listen · verse '+x.verse;
  if(key.startsWith('publisher:'))return 'Saved time · '+clock(x.time);
  return 'Resume at '+clock(x.time)
 }
 function study(){
  const section=by('continue-study');
  if(!section)return;
  const listNode=by('recent-places'),toggle=by('save-places'),remove=by('erase-places'),message=by('places-status');
  const all=by('show-places');
  let expanded=false,refreshPending=false;
  function draw(){
   refreshPending=false;
   section.hidden=false;
   try{
    toggle.checked=!localStorage.getItem(off);
    const stopped=paused(),available=toggle.checked&&!stopped;
    message.textContent=stopped?'Saving is paused in your study record.':toggle.checked?'':'Saving is off. Your previous places remain on this device until you clear them.';
    const rows=list();
    remove.disabled=!rows.length&&!legacyScenes().length&&!localStorage.getItem('veymont-film-places')&&!localStorage.getItem('veymont-audio-places');
    listNode.replaceChildren();
    const visible=available?rows.filter(x=>enabled(x.key)):[];
    if(visible.length<=6)expanded=false;
    all.hidden=visible.length<=6;
    all.setAttribute('aria-expanded',String(expanded));
    all.textContent=expanded?'Show only recent places':'Show all '+visible.length+' saved places';
    if(!available)return;
    for(const {key,item} of visible.slice(0,expanded?max:6)){
     const li=document.createElement('li'),a=document.createElement('a'),label=document.createElement('span'),meta=document.createElement('span');
     a.href=item.href;label.textContent=item.title;meta.textContent=summary(key,item);
     const forget=document.createElement('button');
     forget.type='button';forget.className='forget-place';forget.textContent='Remove';
     forget.setAttribute('aria-label','Remove '+item.title+' · '+summary(key,item));
     forget.onclick=()=>{
      if(!window.confirm('Remove this place? If position sync is on, linked devices will also forget it.'))return;
      if(!clear(key)){message.textContent='Could not remove this place.';return}
      if(key.startsWith('film:'))forgetOld('film',key.slice(5));
      if(key.startsWith('bible:')&&item.track)forgetOld('audio',item.track);
      const index=Array.from(listNode.children).indexOf(li);
      draw();message.textContent='Place removed.';
      const next=listNode.children[index]||listNode.lastElementChild;
      (next?.querySelector('a')||by('continue-title')).focus();
     };
     a.append(label,meta);li.append(a,forget);listNode.append(li);
    }
    if(!listNode.childElementCount)message.textContent='Your recent readings and recordings will appear here.';
   }catch{toggle.disabled=remove.disabled=true;toggle.checked=false;message.textContent='This browser cannot save your places.'}
  }
  all.onclick=()=>{expanded=!expanded;draw();if(expanded)listNode.children[6]?.querySelector('a')?.focus();else by('continue-title').focus()};
  toggle.onchange=()=>{
   try{
    if(toggle.checked)localStorage.removeItem(off);
    else localStorage.setItem(off,'1');
    draw()
   }catch{draw();message.textContent='This browser could not change the setting.'}
  };
  remove.onclick=()=>{
   if(!window.confirm('Clear all saved places? If position sync is on, linked devices will also forget them. Your notebook and completed work will stay.'))return;
   try{erase();draw();message.textContent='Saved places cleared.'}
   catch{message.textContent='This browser could not clear all places.'}
  };
  function refresh(){
   // A playing tab changes its time frequently. Do not replace a focused control.
   if(listNode.contains(document.activeElement)){refreshPending=true;return}
   draw();
  }
  listNode.addEventListener('focusout',()=>{if(refreshPending)queueMicrotask(refresh)});
  window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(prefix)||e.key.startsWith(off)||e.key===record)refresh()});
  window.addEventListener('veymont:places',refresh);
  window.addEventListener('pageshow',draw);
  draw()
 }

 // Keep native controls usable when storage, network or metadata is unavailable.
 // A direct transcript seek wins. A normal Play on a fresh visit uses the bookmark.
 const bound=new WeakSet(),players=new Set();
 function bind(player){
  if(bound.has(player)||player.id==='humanplayer'||player.dataset.program||!player.controls)return;
  bound.add(player);
  const film=player.dataset.film,originPath=location.pathname;
  const button=film?by('film-resume'):document.createElement('button');
  if(!button)return;
  if(!film){button.type='button';button.className='resume-media';player.after(button)}
  let key='',savedAt=-1,last=-1,pending=0,playing=false,chosen=false,restoring=false,updated=0;
  function identify(){
   if(film)return 'film:'+film;
   if(player.dataset.resumeKey)return player.dataset.resumeKey;
   if(player.id==='music')return 'music:'+new URL(player.src,location.href).pathname;
   return 'media:'+originPath;
  }
  function reset(){
   const id=identify();
   if(key===id)return;
   key=id;savedAt=last=-1;pending=updated=0;playing=chosen=restoring=false;
  }
  function previous(){
   if(!enabled(key))return null;
   const item=read(key);
   if(item)return item;
   const t=film&&stored('film',film);
   return t>0&&t<112?{time:t,updated:0}:null
  }
  function show(){
   reset();
   const x=previous();
   button.hidden=!x||!x.time||!player.paused||Math.abs(player.currentTime-x.time)<.3||x.time>=player.duration;
   if(!button.hidden)button.textContent='Resume at '+clock(x.time);
   if(film)by('film-status').textContent=enabled(key)?'': 'Saving is off for this browser or study record.'
  }
  function flush(){
   const t=player.currentTime,d=player.duration;
   if(!playing||player.ended||player.error||player.seeking||pending||restoring||key!==identify()||!Number.isFinite(t)||t===last||t<=0||t>=d)return;
   const title=player.id==='music'?by('piece').textContent:player.getAttribute('aria-label');
   const extra=player.id==='music'?{href:'/music#'+key.split('/').pop().replace(/\.mp3$/,'')}:{href:originPath};
   if(save(key,t,d,title,extra)){
    last=t;savedAt=t;updated=read(key)?.updated||0;
   }
  }
  function restore(){
   if(!pending||!player.readyState)return;
   if(pending>=player.duration){pending=0;return}
   try{restoring=true;player.currentTime=pending;pending=0}
   catch{restoring=false;pending=0;button.hidden=false}
  }
  function start(){
   reset();
   const x=previous();
   if(!chosen&&x&&(!player.currentTime||x.updated>updated)&&!player.seeking){
    pending=x.time;updated=x.updated;restore();
   }
   playing=true;chosen=false;button.hidden=true;
  }
  button.onclick=()=>{
   const x=previous();if(!x){show();return}
   pending=x.time;updated=x.updated;restore();
   player.play()?.catch(()=>{pending=0;show()});
  };
  player.addEventListener('play',start);
  player.addEventListener('loadedmetadata',()=>{reset();restore();show()});
  player.addEventListener('canplay',restore);
  player.addEventListener('seeking',()=>{if(!restoring){pending=0;chosen=true}});
  player.addEventListener('seeked',()=>{
   restoring=false;
   if(!player.paused){chosen=false;flush()}
   else if(chosen&&player.currentTime>0){playing=true;flush();playing=false}
   show()
  });
  player.addEventListener('timeupdate',()=>{if(Math.abs(player.currentTime-savedAt)>=2)flush()});
  player.addEventListener('pause',()=>{flush();playing=false;show()});
  player.addEventListener('webkitendfullscreen',flush);
  player.addEventListener('leavepictureinpicture',flush);
  player.addEventListener('waiting',flush);
  player.addEventListener('ended',()=>{
   if(key===identify()&&enabled(key)){
    clear(key);
    if(film)forgetOld('film',film)
   }
   playing=false;last=savedAt=-1;chosen=false;button.hidden=true
  });
  player.addEventListener('emptied',show);
  if(film)preference('film',show);
  players.add({player,flush,show});
  show()
 }
 function init(){
  study();
  const scan=node=>{
   if(node.matches?.('audio,video'))bind(node);
   node.querySelectorAll?.('audio,video').forEach(bind);
  };
  scan(document);
  new MutationObserver(changes=>{
   for(const change of changes){
    if(change.type==='attributes')bind(change.target);
    else change.addedNodes.forEach(scan);
   }
   for(const row of players)if(!row.player.isConnected){row.flush();players.delete(row);bound.delete(row.player)}
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['controls']});
  const flush=()=>players.forEach(row=>row.flush()),refresh=()=>players.forEach(row=>row.show());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else refresh()});
  window.addEventListener('pagehide',flush);
  document.addEventListener('freeze',flush);
  window.addEventListener('veymont:places',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(prefix)||e.key.startsWith(off)||e.key===record)refresh()});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})();
