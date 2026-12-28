(() => {
 'use strict';
 const sameOrigin=location.origin;
 const safePage=value=>{
  try{
   const u=new URL(value,sameOrigin);
   const allowed=/^\/(?:my-study(?:\/portal)?|my-stats|daily|bible(?:\/[a-z0-9-]+(?:\/\d+)?)?|courses(?:\/[a-z0-9-]+(?:\/(?:\d+|paper))?)?|library|bibliography(?:\/[a-z0-9-]+)*|(?:curriculum|old-testament|new-testament|close-reading|guided|topics|languages|seminary|questions|watch|institute)(?:\/[a-z0-9-]+)*|seminars|lesson\/\d+|notebook|writing|sermons|offline)$/;
   if(u.origin!==sameOrigin||u.username||u.password||!allowed.test(u.pathname)||u.searchParams.has('reader')||u.pathname.startsWith('/bibliography/request/')||u.pathname==='/library'&&['catalogue','q','subject','offset'].some(k=>u.searchParams.has(k)))return null;
   // Carry only structural reading locations, never arbitrary query text or
   // the free-form search state sometimes held in a fragment.
   const query=new URLSearchParams();
   for(const [key,pattern] of [['form',/^\d{1,7}$/],['review',/^(?:dept|case|seminar|research)-\d+(?:,(?:dept|case|seminar|research)-\d+){0,3}$/],['round',/^\d{1,6}$/],['paragraph',/^(?:p-)?\d{1,6}$/],['offset',/^\d{1,6}$/]]){
    const item=u.searchParams.get(key);if(item&&pattern.test(item))query.set(key,item);
   }
   const day=u.searchParams.get('date');
   if(u.pathname==='/daily'&&/^\d{4}-\d{2}-\d{2}$/.test(day||''))query.set('date',day);
   const hash=/^#[a-z0-9_:-]{1,120}$/i.test(u.hash)?u.hash:'';
   return u.pathname+(query.size?'?'+query.toString():'')+hash;
  }catch{return null}
 };
 const musicPage=u=>u.origin===sameOrigin&&['/music','/music/study'].includes(u.pathname);
 const carryReading=a=>{
  if(!a)return;const current=safePage(location.href);if(!current)return;
  try{const u=new URL(a.href,location.href);if(musicPage(u)&&!u.searchParams.has('page')&&(!u.searchParams.has('study')||a.dataset.musicReadingLink==='true')){u.searchParams.set('study',current);a.href=u.href;a.dataset.musicReadingLink='true'}}catch{}
 };
 if(window.parent===window){
  document.querySelectorAll('a[href]').forEach(carryReading);
  document.addEventListener('click',e=>carryReading(e.target.closest?.('a[href]')),true);
  window.addEventListener('hashchange',()=>document.querySelectorAll('a[href]').forEach(carryReading));
 }
 // Only Veymont's own listening frame receives these reports. External players
 // remain cross-origin and keep their existing origin/source checks.
 if(window.parent!==window){
  let host;try{if(parent.location.origin===sameOrigin&&parent.document.getElementById('music-reading')?.contentWindow===window)host=parent}catch{}
  if(host){
   document.documentElement.classList.add('within-listening-room');
   const report=(type,extra={})=>host.postMessage({veymontMusic:type,...extra},sameOrigin);
   const reportPage=()=>{const path=safePage(location.href);if(path)report('page',{path,title:document.title})};
   reportPage();window.addEventListener('hashchange',reportPage);window.addEventListener('popstate',reportPage);
   document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement)report('spoken')},true);
   document.addEventListener('veymont:spoken-playing',()=>report('spoken'));
   document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hasAttribute('download'))return;
    const u=new URL(a.href,location.href);
    if(musicPage(u)){e.preventDefault();report('controls');return}
    if(u.origin!==sameOrigin){a.target='_blank';a.rel='noopener noreferrer';return}
    if(!safePage(u.href)){a.target='_top';return}
    if(a.target==='_blank')a.removeAttribute('target');
   },true);
   document.addEventListener('click',e=>{if(e.target.closest?.('#guest-load,#publisher-play,[data-guest-source]'))report('spoken')},true);
   document.addEventListener('submit',e=>{if(e.target.action&&!safePage(e.target.action))e.target.target='_top'},true);
   document.addEventListener('toggle',e=>{if(e.target.id==='publisher-player'&&e.target.open)report('spoken')},true);
  }
 }
 const room=document.getElementById('music-room');if(!room)return;
 const by=id=>document.getElementById(id),audio=by('music'),frame=by('music-reading');
 let tracks;try{tracks=JSON.parse(room.dataset.tracks)}catch{return}
 if(!Array.isArray(tracks)||!tracks.length)return;
 const key='veymont-listening-settings-v1',owner='veymont-listening-owner-v1';
 let index=0,session=room.dataset.session==='true',timerEnds=0,nextWait,installPrompt,selection=0,storageBusy=false;
 const tabId=(crypto.randomUUID?.()||Math.random().toString(36).slice(2));
 let channel=null;try{if(typeof BroadcastChannel==='function')channel=new BroadcastChannel('veymont-listening')}catch{}
 let settings={volume:18,repeat:true,yield:true,remember:false};
 try{const s=JSON.parse(localStorage.getItem(key));if(s?.remember===true){settings={volume:Number.isFinite(s.volume)?Math.max(0,Math.min(100,s.volume)):18,repeat:s.repeat!==false,yield:s.yield!==false,remember:true};index=Math.max(0,tracks.findIndex(t=>t.id===s.track))}}catch{}
 const announced=(message)=>{by('music-status').textContent=message};
 function save(){try{if(settings.remember)localStorage.setItem(key,JSON.stringify({...settings,track:tracks[index].id}));else localStorage.removeItem(key)}catch{announced('Settings could not be saved in this browser. Playback still works.')}}
 function updateMetadata(){
  if(!('mediaSession' in navigator))return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:tracks[index].title,artist:'Johann Sebastian Bach · Kimiko Ishizaka',album:'Veymont · The listening room'});navigator.mediaSession.playbackState=audio.paused?'paused':'playing'}catch{}
 }
 function selected(i){
  clearTimeout(nextWait);window.VeymontResume?.flushPlayer(audio);
  index=(i+tracks.length)%tracks.length;selection++;audio.src=tracks[index].file;
  by('piece').textContent=tracks[index].title;
  document.querySelectorAll('[data-music-track]').forEach(a=>{if(a.dataset.musicTrack===tracks[index].id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  updateMetadata();save();
 }
 async function play(){clearTimeout(nextWait);const current=selection;try{await audio.play()}catch{if(current===selection)announced('Choose Play to begin this piece.')}}
 function pause(message){clearTimeout(nextWait);audio.pause();if(message)announced(message)}
 function move(step){selected(index+step);void play()}
 function yieldToStudy(){if(settings.yield&&!audio.paused)pause('Paused for your spoken study. Choose Play when you are ready for music again.')}
 window.VeymontMusic={pauseForStudy:yieldToStudy};
 const hash=location.hash.slice(1),requested=new URL(location.href).searchParams.get('track');
 const wanted=tracks.findIndex(t=>t.id===(requested||hash));if(wanted>=0)index=wanted;
 selected(index);audio.volume=settings.volume/100;
 by('music-volume').value=String(settings.volume);by('music-volume-value').value=settings.volume+'%';
 by('music-repeat').checked=settings.repeat;by('music-yield').checked=settings.yield;by('music-remember').checked=settings.remember;
 by('music-volume').addEventListener('input',e=>{settings.volume=+e.target.value;audio.volume=settings.volume/100;by('music-volume-value').value=settings.volume+'%';save()});
 for(const [id,setting] of [['music-repeat','repeat'],['music-yield','yield'],['music-remember','remember']])by(id).addEventListener('change',e=>{settings[setting]=e.target.checked;save()});
 by('music-timer').addEventListener('change',e=>{timerEnds=+e.target.value?Date.now()+(+e.target.value)*60000:0;audio.volume=settings.volume/100;announced(timerEnds?'Music will stop in '+e.target.value+' minutes.':'Sleep timer cleared.')});
 setInterval(()=>{
  if(!timerEnds)return;const left=timerEnds-Date.now();
  if(left<=0){timerEnds=0;pause('Your listening time has finished.');audio.volume=settings.volume/100;by('music-timer').value='0'}
  else if(left<8000)audio.volume=settings.volume/100*left/8000;
 },1000);
 audio.addEventListener('play',()=>{
  if(!channel)try{localStorage.setItem(owner,JSON.stringify({tabId}))}catch{}
  channel?.postMessage({type:'playing',tabId});updateMetadata();announced('Playing · '+tracks[index].title);
 });
 const releaseOwner=()=>{if(!channel)try{if(JSON.parse(localStorage.getItem(owner))?.tabId===tabId)localStorage.removeItem(owner)}catch{}};
 audio.addEventListener('pause',()=>{releaseOwner();updateMetadata()});
 audio.addEventListener('ended',()=>{if(index+1<tracks.length||settings.repeat)nextWait=setTimeout(()=>move(1),1500);else announced('The collection has finished.')});
 audio.addEventListener('error',()=>announced('This recording could not load. Choose another piece or use its download link.'));
 const elsewhere=id=>{if(id&&id!==tabId&&!audio.paused)pause('Music is playing in another Veymont window.')};
 channel?.addEventListener('message',e=>{if(e.data?.type==='playing')elsewhere(e.data.tabId)});
 window.addEventListener('storage',e=>{if(e.key===owner){try{elsewhere(JSON.parse(e.newValue)?.tabId)}catch{}}});
 by('music-previous').onclick=()=>move(-1);by('music-next').onclick=()=>move(1);
 by('music-options').onclick=()=>{const open=by('music-settings').hidden;by('music-settings').hidden=!open;by('music-options').setAttribute('aria-expanded',String(open))};
 document.querySelectorAll('[data-music-track]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();selected(tracks.findIndex(t=>t.id===a.dataset.musicTrack));void play()}));
 if('mediaSession' in navigator){for(const [action,handler] of Object.entries({play:()=>void play(),pause:()=>pause(),previoustrack:()=>move(-1),nexttrack:()=>move(1),seekbackward:()=>{audio.currentTime=Math.max(0,audio.currentTime-10)},seekforward:()=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+10)},seekto:e=>{if(Number.isFinite(e.seekTime))audio.currentTime=Math.max(0,Math.min(Number.isFinite(audio.duration)?audio.duration:e.seekTime,e.seekTime))}})){try{navigator.mediaSession.setActionHandler(action,handler)}catch{}}}
 function enterStudy(start=false){
  session=true;document.querySelector('main').classList.add('music-session');document.body.classList.add('music-session-active');
  by('music-workspace').hidden=false;
  const u=new URL(location.href),study=safePage(u.searchParams.get('page')||u.searchParams.get('study')||'/my-study/portal')||'/my-study/portal';
  const destination=navigator.onLine===false?'/offline':study;
  if(frame.getAttribute('src')!==destination)frame.src=destination;by('music-exit').href=study;
  if(u.pathname!=='/music/study')history.pushState(null,'','/music/study?page='+encodeURIComponent(study));
  if(start)void play();
 }
 by('music-study').onclick=()=>enterStudy(true);
 if(session)enterStudy();
 document.querySelectorAll('[data-study-destination]').forEach(a=>a.onclick=e=>{const path=safePage(a.href);if(!path)return;e.preventDefault();frame.src=path;frame.focus()});
 frame.addEventListener('load',()=>{
  try{const doc=frame.contentDocument;if(!doc)return;doc.documentElement.classList.add('within-listening-room');
   doc.addEventListener('play',yieldToStudy,true);
   doc.querySelectorAll('audio,video').forEach(player=>player.addEventListener('play',yieldToStudy));
  }catch{announced('Open this destination outside the listening room to continue.')}
 });
 window.addEventListener('message',e=>{
  if(e.origin!==sameOrigin||e.source!==frame.contentWindow||!e.data||typeof e.data!=='object')return;
  if(e.data.veymontMusic==='spoken')yieldToStudy();
  if(e.data.veymontMusic==='controls'){by('music-settings').hidden=false;by('music-options').setAttribute('aria-expanded','true');by('music-options').focus()}
  if(e.data.veymontMusic==='page'){
   const path=safePage(e.data.path);if(!path)return;
   by('music-exit').href=path;
   if(path.startsWith('/watch/live/'))yieldToStudy();
   history.replaceState(null,'','/music/study?page='+encodeURIComponent(path));
   if(typeof e.data.title==='string')frame.title=e.data.title.slice(0,180);
  }
 });
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;by('music-install').hidden=false});
 by('music-install').onclick=async()=>{if(!installPrompt)return;try{await installPrompt.prompt()}catch{announced('Use your browser’s install or Add to Home Screen option.')}finally{installPrompt=null;by('music-install').hidden=true}};
 function serviceMessage(worker,type){return new Promise((resolve,reject)=>{
  const c=new MessageChannel(),finish=()=>{clearTimeout(timeout);c.port1.close()},timeout=setTimeout(()=>{finish();reject(Error('Timed out'))},120000);
  c.port1.onmessage=e=>{finish();if(e.data?.ok)resolve(e.data);else reject(Error(e.data?.error||'Storage unavailable'))};
  try{worker.postMessage({type},[c.port2])}catch(error){finish();reject(error)}
 })}
 const ownCache=name=>name==='veymont-music-v1'||name==='veymont-music-pending-v1'||name==='veymont-music-index-v1'||name.startsWith('veymont-music-copy-v1-');
 async function savedCopy(){
  const names=await caches.keys();
  if(names.includes('veymont-music-index-v1')){
   const index=await caches.open('veymont-music-index-v1'),marker=await index.match('/music/.offline-index');
   if(marker)try{const data=await marker.json();if(typeof data.cache==='string'&&data.cache.startsWith('veymont-music-copy-v1-')&&names.includes(data.cache))return true}catch{}
  }
  if(!names.includes('veymont-music-v1'))return false;
  const legacy=await caches.open('veymont-music-v1');
  return !!await legacy.match('/music/study')&&(await Promise.all(tracks.map(t=>legacy.match(t.file)))).every(Boolean);
 }
 const storageButtons=busy=>{storageBusy=busy;by('music-save').disabled=busy;by('music-remove').disabled=busy};
 by('music-save').onclick=async()=>{
  if(storageBusy)return;storageButtons(true);announced('Saving the listening room and six recordings…');
  try{
   if(!('serviceWorker' in navigator))throw Error('Offline listening is unavailable in this browser.');
   await navigator.serviceWorker.register('/offline.js',{scope:'/offline',updateViaCache:'none'});
   const reg=await navigator.serviceWorker.register('/music-worker.js',{scope:'/music',updateViaCache:'none'});
   const worker=reg.installing||reg.waiting||reg.active;
   if(!worker)throw Error('Offline reader did not start.');
   if(worker.state!=='activated')await new Promise((resolve,reject)=>{
    const finish=()=>{if(worker.state==='activated'){clearTimeout(t);worker.removeEventListener('statechange',finish);resolve()}else if(worker.state==='redundant'){clearTimeout(t);worker.removeEventListener('statechange',finish);reject(Error('Service worker could not activate.'))}};
    const t=setTimeout(()=>{worker.removeEventListener('statechange',finish);reject(Error('Service worker did not start.'))},30000);worker.addEventListener('statechange',finish);finish();
   });
   const result=await serviceMessage(reg.active||worker,'SAVE');
   by('music-remove').hidden=false;announced('Saved all '+result.count+' pieces. Bookmark this listening room; saved studies remain on the Offline shelf.');
  }catch(e){announced('Offline save could not finish. '+(e.message||'Try the download links.'))}finally{storageButtons(false)}
 };
 by('music-remove').onclick=async()=>{
  if(storageBusy)return;storageButtons(true);
  try{
   const reg=await navigator.serviceWorker?.getRegistration('/music');
   if(reg?.active)await serviceMessage(reg.active,'REMOVE');
   else for(const name of (await caches.keys()).filter(ownCache))await caches.delete(name);
   by('music-remove').hidden=true;announced('Offline music removed. Your saved studies and notebook are unchanged.');
  }catch{announced('The offline copy could not be removed.')}finally{storageButtons(false)}
 };
 if('caches' in window)savedCopy().then(exists=>{by('music-remove').hidden=!exists}).catch(()=>{});
 window.addEventListener('popstate',()=>{if(location.pathname==='/music/study')enterStudy();else{session=false;document.querySelector('main').classList.remove('music-session');document.body.classList.remove('music-session-active');by('music-workspace').hidden=true;frame.removeAttribute('src')}});
 window.addEventListener('pagehide',e=>{clearTimeout(nextWait);if(!e.persisted){channel?.close();releaseOwner()}save()});
})();
