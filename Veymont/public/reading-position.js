// Reading places are local and independent of marks, answers and notebook backups.
(function(){
 'use strict';
 function attach(back){
 const memory=window.VeymontResume,by=id=>document.getElementById(id);
 const path=location.pathname.replace(/\/+$/,''),main=by('main');
 if(!memory||!main)return;
 const params=new URLSearchParams(location.search),archivePage=document.body.classList.contains('archive');
 if(archivePage&&(params.get('q')||params.has('revision')))return;
 const index=path==='/scripture/index'&&/^[a-z0-9-]+$/.test(params.get('book')||'')&&/^\d{1,3}$/.test(params.get('chapter')||'')&&main.querySelector('h2');
 const leaf=/^\/collections\/[a-z0-9-]+$/.test(path)&&main.querySelector('input[name="leaf"]');
 const desk=path==='/desk-tools';
 const routes=[
  /^\/library\/pg-\d+$/,
  /^\/(?:study|encyclopedia|resources)\/[a-z0-9-]+\/[a-z0-9-]+$/,
  /^\/(?:language|atlas|dictionary\/historical|journal)\/[a-zA-Z0-9-]+$/,
  /^\/scripture\/[a-z0-9-]+\/\d+\/\d+$/,
  /^\/(?:bible|courses)\/[a-z0-9-]+\/\d+$/,
  /^\/(?:lesson|guided(?:\/plan)?)\/\d+$/,
  /^\/close-reading\/[a-z0-9-]+\/\d+(?:\/[1-3])?$/,
  /^\/new-testament\/[a-z0-9-]+\/\d+(?:\/[1-5])?$/,
  /^\/(?:topics|languages|seminary)\/[a-z0-9-]+\/(?:\d+|exam)$/,
  /^\/questions\/[a-z0-9-]+(?:\/guide)?$/,
  /^\/institute\/[a-z0-9-]+\/[a-z0-9-]+$/,
  /^\/bibliography\/(?:read\/pg-\d+|volume\/[a-z0-9-]+|homiletic\/[a-z0-9-]+\/\d+|treasury\/(?:\d+|indexes)|luther)$/
 ];
 const watch=/^\/watch\/[a-z0-9-]+$/.test(path)&&main.querySelector('#transcript,#study,[data-manuscript]');
 if(!desk&&!watch&&!index&&!leaf&&!routes.some(re=>re.test(path)))return;
 const book=by('library-reader')||main.querySelector('article.source-reader');
 if(((path.startsWith('/bibliography/read/')||path.startsWith('/library/'))&&!book)||(path.startsWith('/bible/')&&!by('scripture')))return;
 function read(key){try{return memory.read(key)}catch{return null}}
 function save(...args){try{memory.save(...args)}catch{/* Reading works without storage. */}}
 function clear(key){try{if(!memory.enabled||memory.enabled(key))memory.clear(key)}catch{/* Storage is optional. */}}
 function scroll(top){window.scrollTo({top:Math.max(0,top),behavior:'instant'})}
 function limit(){return Math.max(0,document.documentElement.scrollHeight-window.innerHeight)}
 const ids=/^(?:v\d+|p-\d+|entry-\d+|section-\d+|leaf-\d+|scene-\d+|case-\d+|reading|teaching|discussion|study|transcript|archivetext|guided-work|lessontext|unitlecture|check)$/;
 // Sample visible text instead of measuring every paragraph of a large volume.
 function marker(){
  for(const fraction of [.13,.28,.45]){
   const node=document.elementFromPoint(window.innerWidth/2,window.innerHeight*fraction);
   const point=node?.closest('p[id],h2[id],article[id],section[id],button.verse[id],#archivetext,#guided-work');
   if(point&&ids.test(point.id)&&main.contains(point))return point;
  }
  return book?.querySelector('.ed-paragraph,section[id]')||null;
 }
 // Books are served in blocks of 40 paragraphs. Rebuild a safe public link even
 // if the reader originally arrived through a citation or a private search URL.
 function bookOffset(){
  const prev=book.querySelector('[rel="prev"]')||main.querySelector('.results-pagination a');
  if(prev&&prev.textContent.startsWith('Next'))return 0;
  return prev?Number(new URL(prev.href).searchParams.get('offset'))+40:0;
 }
 function follow({href=path,title=document.title.replace(/\s*\| Veymont$/,''),restore=true,extra={},changed=false}={}){
  const key='reading:'+(desk||index?href:path),panel=by('commentary'),pin=panel?.querySelector('.f-pin');
  const film=by('film-player')&&by('transcript'),lecture=by('lecture'),remember=by('lecture-remember');
  const singleScene=()=>lecture&&(remember?.checked===false||lecture.querySelector('.lecture-scene[hidden]'));
  const controller=new AbortController(),signal=controller.signal;
  function on(node,name,fn){node?.addEventListener(name,fn,{passive:true,signal})}
  let timer,dirty=false,action,started=window.scrollY,frame,watcher,wait,restoredY,restoredPin;
  const route=location.pathname+location.search;
  const samePage=()=>route===location.pathname+location.search;
  const stopAdjusting=()=>{clearTimeout(wait);watcher?.disconnect();cancelAnimationFrame(frame)};
  function hide(){
   action?.remove();action=null;
  }
  function offer(label,fn){
   hide();started=window.scrollY;
   action=document.createElement('button');
   action.type='button';action.className='reading-start';action.textContent=label;
   action.onclick=()=>{hide();fn()};
   document.body.appendChild(action);
  }
  function restart(){
   stopAdjusting();dirty=false;clear(key);
   if(panel&&!panel.hidden)panel.querySelector('[data-done-notes]')?.click();
   const top=main.querySelector('.page:not([hidden]) h1')||main.querySelector('h1');
   if(top){top.tabIndex=-1;top.focus({preventScroll:true})}
   scroll(0);
  }
  function flush(){
   clearTimeout(timer);
   if(!dirty||!samePage())return;
   dirty=false;
   if(document.fullscreenElement||singleScene())return;
   if(film&&film.getBoundingClientRect().top>window.innerHeight*.42)return;
   const end=limit(),y=Math.max(0,Math.min(end,Math.round(window.scrollY)));
   if(end<64)return;
   const note=panel&&!panel.hidden&&main.querySelector('.f-chosen');
   if(y<48&&!note&&!extra.segment){if(read(key))clear(key);return}
   const point=marker(),data={...extra,href,ratio:y/end};
   if(point){data.anchor=point.id;data.offset=Math.round(-point.getBoundingClientRect().top)}
   if(book)data.href=path+'?offset='+bookOffset();
   if(note){data.verse=Number(note.id.slice(1));data.pin=Math.round(pin?.scrollTop||0)}
   save(key,Math.max(y,1),end,title,data);
  }
  function moved(event){
   if(document.hidden||signal.aborted||!samePage())return;
   if(event&&pin&&event.target===pin&&pin.scrollTop===restoredPin)return;
   if(event&&event.target!==pin&&window.scrollY===restoredY)return;
   restoredY=restoredPin=undefined;
   if(action&&Math.abs(window.scrollY-started)>100&&document.activeElement!==action)hide();
   dirty=true;clearTimeout(timer);timer=setTimeout(flush,220);
  }
  function adjust(saved){
   if(signal.aborted||!samePage())return;
   const end=limit(),point=ids.test(saved.anchor)?by(saved.anchor):null;
   let y=Number.isFinite(saved.ratio)?saved.ratio*end:saved.time;
   if(point&&main.contains(point)&&point.getClientRects().length&&Number.isFinite(saved.offset)){
    y=window.scrollY+point.getBoundingClientRect().top+saved.offset;
   }
   if(pin&&!panel.hidden&&Number.isFinite(saved.pin))pin.scrollTop=Math.max(0,saved.pin);
   scroll(Math.min(end,y));started=restoredY=window.scrollY;restoredPin=pin?.scrollTop;
  }
  function resume(saved){
   if(panel?.hidden&&Number.isInteger(saved.verse)&&by('v'+saved.verse)){
    panel.dispatchEvent(new CustomEvent('readingopen',{detail:saved.verse}));
   }
   adjust(saved);
   if(window.ResizeObserver){
    // Images, fonts and optional historical commentaries may arrive later.
    watcher=new ResizeObserver(()=>adjust(saved));
    watcher.observe(main);
    if(pin)watcher.observe(by('reading-source')||pin);
    wait=setTimeout(stopAdjusting,2400);
   }
   if(window.scrollY>0||saved.verse)offer('Back to start',restart);
  }
  function open(){
   const saved=read(key);
   if(!saved||!Number.isFinite(saved.time)||saved.time<1||(!desk&&(location.hash||window.scrollY>0)))return;
   if(singleScene()||(lecture&&read('lecture:'+path)?.updated>saved.updated))return;
   if(leaf&&saved.href!==href){
    const page=/^\?leaf=(\d{1,6})$/.exec(String(saved.href||'').slice(path.length));
    if(page&&!params.has('leaf'))offer('Continue reading',()=>location.assign(path+'?leaf='+page[1]));
    return;
   }
   if(book){
    if(params.has('paragraph'))return;
    const offset=/^\?offset=(\d{1,6})$/.exec(String(saved.href||'').slice(path.length));
    if(offset&&+offset[1]!==bookOffset()){
     if(!params.has('offset'))offer('Continue reading',()=>location.assign(path+'?offset='+offset[1]));
     return;
    }
    if(saved.anchor&&!by(saved.anchor))return;
   }
   if(film)offer('Continue reading',()=>resume(saved));
   else resume(saved);
  }
  for(const name of ['wheel','pointerdown','touchstart','keydown','hashchange'])on(window,name,stopAdjusting);
  on(window,'keydown',e=>{if(e.key==='Escape')hide()});
  on(window,'scroll',moved);
  on(pin,'scroll',moved);
  if(remember){
   const forget=()=>{if(!remember.checked){dirty=false;hide();clear(key)}};
   on(remember,'change',forget);on(by('lecture-forget'),'click',forget);
  }
  if(panel)on(main,'click',event=>{
   if(event.target.closest('.f-pen,.f-open,[data-step],[data-done-notes]'))moved();
  });
  if(archivePage)on(document,'click',event=>{if(event.target.closest('a[href]'))flush()});
  on(window,'pagehide',()=>{stopAdjusting();flush()});
  on(document,'visibilitychange',()=>{if(document.hidden)flush()});
  // A background tab with an older position must not overwrite a newer tab.
  on(window,'storage',e=>{
   if(e.key===null||e.key==='vm-position:'+key){dirty=false;hide();stopAdjusting()}
  });
  on(window,'veymont:places',()=>{
   // An incoming bookmark may be newer than the point on screen. Offer it
   // without moving the reader during an active lesson.
   const item=read(key);
   if(item&&!dirty&&!location.hash&&!singleScene()&&samePage()&&Math.abs(window.scrollY-item.time)>80){
    offer('Continue reading',openFromSync);
   }
   function openFromSync(){
    hide();const place=read(key);
    if(!place)return;
    if((book||leaf)&&place.href!==href&&place.href.startsWith(path+'?'))location.assign(place.href);
    else resume(place);
   }
  });
  if(restore)frame=requestAnimationFrame(open);
  if(changed)moved();
  return ()=>{stopAdjusting();hide();flush();controller.abort()};
 }
 if(!desk){
  // Let explicit links and the browser's history and reload restoration win.
  const href=index?path+'?book='+params.get('book')+'&chapter='+params.get('chapter'):
   leaf?path+'?leaf='+Number(leaf.defaultValue):path;
  return follow({href,title:index?index.textContent:undefined,restore:!back&&!location.hash});
 }
 // The original Study Desk is a separate, hash-routed reader. Its classic
 // script owns the chapter array, voice queue and archive pagination.
 const verses=by('verses'),archive=by('archivetext'),audio=by('humanplayer'),track=by('humantrack');
 if(!verses||!archive||!audio||!track)return;
 const chapter=()=>path+'#read/'+by('book').value+'/'+by('chapter').value;
 const heading=()=>by('chapter-title').textContent;
 let detach,volume,voiceButton;
 function leave(){
  detach?.();detach=null;volume=null;
  voiceButton?.remove();voiceButton=null;
 }
 window.addEventListener('hashchange',leave,true);
 function chapterReady(){
  if(by('read').hidden)return;
  leave();
  if(!verses.querySelector('button.verse'))return;
  const explicit=/^#read\/\d+\/\d+\/[1-9]\d*/.test(location.hash);
  detach=follow({href:chapter(),title:heading(),restore:!explicit&&!back});
  const saved=read('desk-voice:'+chapter());
  if(saved&&Number.isInteger(saved.time)&&saved.time>1&&by('v'+saved.time)&&!by('speakplay').disabled){
   const target=chapter();
   voiceButton=document.createElement('button');
   voiceButton.type='button';voiceButton.textContent='Resume at verse '+saved.time;
   voiceButton.onclick=()=>{
    if(target===chapter())speakQueue(chapterSpeech.slice(saved.time-1),'chapter');
   };
   by('speakplay').after(voiceButton);
  }
 }
 new MutationObserver(chapterReady).observe(verses,{childList:true});
 new MutationObserver(()=>{
  const current=verses.querySelector('button.speaking');
  if(current&&!by('read').hidden){
   voiceButton?.remove();
   save('desk-voice:'+chapter(),Number(current.id.slice(1)),verses.childElementCount,heading(),{href:chapter()});
  }else if(by('speakstatus').textContent==='Finished listening.')clear('desk-voice:'+chapter());
 }).observe(by('speakstatus'),{childList:true});
 chapterReady();

 // These short readings use one browser utterance per sentence. Retain
 // only its ordinal. Editing a reflection never enters the narration queue.
 function lesson(section,mode,textId,playId,listId){
  const text=by(textId),play=by(playId),status=by(mode+'status');
  if(!text||!play||!status)return;
  const unit=mode==='unit';
  let href,key,sentences;
  function ready(){
   if(by(section).hidden||!text.textContent)return;
   const number=(unit?activeUnit:activeLesson)+1;
   href=path+'#'+section+'/'+number;key='desk-voice:'+href;
   sentences=text.textContent.split(/(?<=\.)\s+/);
   leave();
   detach=follow({href,title:by(mode+'title').textContent,restore:!back});
   const saved=read(key);
   if(play.disabled||!saved||!Number.isInteger(saved.time)||saved.time<2||saved.time>sentences.length)return;
   voiceButton=document.createElement('button');
   voiceButton.type='button';voiceButton.textContent='Resume at sentence '+saved.time;
   voiceButton.onclick=()=>speakQueue(sentences.slice(saved.time-1).map(text=>({text})),mode);
   play.after(voiceButton);
  }
  new MutationObserver(ready).observe(text,{childList:true});
  new MutationObserver(()=>{
   if(!key||by(section).hidden)return;
   if(status.textContent==='Finished listening.')clear(key);
   else if(speechMode===mode&&activeSpeech){
    const n=sentences.indexOf(activeSpeech.text)+1;
    voiceButton?.remove();
    if(n)save(key,n,sentences.length,by(mode+'title').textContent,{href});
   }
  }).observe(status,{childList:true});
  function open(){
   if(by(section).hidden)return;
   const n=Number(location.hash.split('/')[1]);
   if(Number.isInteger(n)&&n>0)by(listId).querySelectorAll('button')[n-1]?.click();
   else ready();
  }
  window.addEventListener('hashchange',open);open();
 }
 lesson('academy','unit','unitlecture','unitlisten','courseoutline');
 lesson('lectures','lesson','lessontext','lessonplay','lessonlist');

 // A manual archive bookmark has priority. A search or page turn in the
 // current volume must never be undone by restoring its previous segment.
 function volumeReady(){
  if(by('archive').hidden||!archive.textContent){if(volume)leave();return}
  const [id,title]=volumes[volumeIndex],href=path+'#archive/'+id;
  const first=volume!==id,saved=first&&read('reading:'+href);
  if(first&&!Object.hasOwn(bookmarks,id)&&saved&&Number.isInteger(saved.segment)&&saved.segment!==volumeOffset&&saved.segment>0&&saved.segment<volumeText.length){
   volumeOffset=saved.segment;
   drawVolume();
   return;
  }
  detach?.();volume=id;
  detach=follow({href,title,restore:first&&saved?.segment===volumeOffset,changed:!first,
   extra:{segment:volumeOffset}});
 }
 new MutationObserver(volumeReady).observe(archive,{childList:true});
 function volumeLink(){
  const match=/^#archive\/(\d+)$/.exec(location.hash);
  if(by('archive').hidden)return;
  if(!match){volumeReady();return}
  const index=volumes.findIndex(row=>Number(row[0])===Number(match[1]));
  if(index>=0){chooseVolume(index);by('archiveopen').click()}
 }
 window.addEventListener('hashchange',volumeLink);
 volumeLink();

 // A LibriVox part can cover several chapters. Key it by recording, not
 // by the currently selected chapter, and seek only after a user starts it.
 const filePattern=/^bible_(\d{3})_kjv_128kb\.mp3$/;
 let last=0,playingFile='',recordingPage='';
 function selected(){
  const match=/^#read\/\d+\/\d+\/0\/(\d{3})$/.exec(location.hash);
  if(match&&track.options.length>1)track.value='bible_'+match[1]+'_kjv_128kb.mp3';
 }
 new MutationObserver(selected).observe(track,{childList:true});selected();
 function rememberAudio(){
  const file=audio.dataset.file;
  if(!filePattern.test(file)||file!==playingFile||audio.ended||!Number.isFinite(audio.duration))return;
  const seconds=audio.currentTime,key='desk-audio:'+file;
  if(seconds<1)return;
  last=seconds;
  const part=filePattern.exec(file)[1];
  save(key,seconds,audio.duration,'KJV recording · Part '+Number(part),{href:recordingPage+'/0/'+part});
 }
 audio.addEventListener('loadedmetadata',()=>{
  playingFile=audio.dataset.file;recordingPage=chapter();last=0;
  if(!filePattern.test(playingFile))return;
  const saved=read('desk-audio:'+playingFile);
  if(saved&&saved.time>=1&&saved.time<audio.duration&&audio.currentTime<1){
   try{audio.currentTime=saved.time}catch{/* Some streams cannot seek. */}
  }
 });
 audio.addEventListener('timeupdate',()=>{if(!audio.paused&&Math.abs(audio.currentTime-last)>=4)rememberAudio()});
 for(const name of ['pause','seeked'])audio.addEventListener(name,rememberAudio);
 audio.addEventListener('ended',()=>{if(filePattern.test(playingFile))clear('desk-audio:'+playingFile)});
 function flushAudio(){if(!audio.paused)rememberAudio()}
 track.addEventListener('change',flushAudio,true);
 by('humanplay').addEventListener('click',flushAudio,true);
 window.addEventListener('pagehide',flushAudio);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAudio()});
}
function init(){
 const main=document.getElementById('main');
 if(!main)return;
 let back=window.performance?.getEntriesByType?.('navigation')[0]?.type==='back_forward';
 let detach=attach(back);
 if(!document.body.classList.contains('archive'))return;
 // Next retains the layout on client navigation. Follow only public routes,
 // and release the old handlers before attaching to the new reading.
 let route=location.pathname+location.search;
 back=false;
 window.addEventListener('popstate',()=>{back=true});
 new MutationObserver(()=>{
  const next=location.pathname+location.search;
  if(next===route)return;
  detach?.();route=next;
  detach=attach(back);back=false;
 }).observe(main,{subtree:true,childList:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
