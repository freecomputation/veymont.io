/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
 'use strict';
 var root=document.getElementById('lecture');
 function control(id){return document.getElementById('lecture-'+id)}
 if(!root||!control('controls')||!/^[a-z][a-z-]{1,50}$/.test(root.dataset.slug))return;

 // Leave the complete, linked transcript alone unless every scene is usable.
 var scenes=Array.from(root.querySelectorAll('article.lecture-scene'));
 var lessons=scenes.map(function(scene,i){
  var h=scene.querySelector('h2');
  var text=Array.from(scene.querySelectorAll('p.narration')).map(function(p){return p.textContent.trim()}).join(' ').trim();
  if(!h||!text||scene.id!=='scene-'+(i+1))return null;
  return {heading:h.textContent.trim(),text:text,words:text.split(/\s+/).length}
 });
 if(!lessons.length||lessons.some(function(s){return !s}))return;
 var links=Array.from(document.querySelectorAll('a[href^="#scene-"]'));
 var select=control('scene'),view=control('view'),prev=control('prev'),next=control('next');
 var follow=control('follow'),stop=control('stop'),pace=control('pace');
 var status=control('status');
 var remember=control('remember'),forget=control('forget'),memory=control('memory');
 var key='veymont-lecture-'+root.dataset.slug;
 var places=window.VeymontResume,place='lecture:'+location.pathname;
 var index=0,single=false,mode='',timer=null,run=0;
 lessons.forEach(function(s,i){
  var option=document.createElement('option');
  option.value=String(i+1);option.textContent=(i+1)+' · '+s.heading;select.appendChild(option)
 });
 function sceneNumber(hash){
  var match=/^#scene-([1-9]\d*)$/.exec(hash);
  return match&&+match[1]<=scenes.length?+match[1]-1:-1
 }

 // Older copies use the scene number as an opt-in. The shared player
 // remembers by default and honours a per-lecture opt-out across tabs.
 function allowed(){return !places||places.enabled(place)}
 function automatic(){
  try{return places&&allowed()&&localStorage.getItem(key)!=='off'}catch(e){return false}
 }
 function memoryState(value,message){
  remember.disabled=!allowed();
  remember.checked=!!value||!!automatic();forget.disabled=!value;
  memory.textContent=message||(value?'Scene '+value+' is saved in this browser.':remember.disabled?'Saving is paused in your study settings.':'')
 }
 function savedScene(){
  try{
   if(!allowed())return null;
   var legacy=localStorage.getItem(key);
   if(legacy==='off')return null;
   var value=(places&&places.read(place)?.time)||legacy;
   return sceneNumber('#scene-'+value)>=0?value:null
  }catch(e){return null}
 }
 function saveScene(explicit){
  if(!explicit&&!remember.checked)return;
  var value=String(index+1);
  try{
   if(places){
    if(!allowed()||(!explicit&&!automatic())){memoryState(savedScene());return}
    if(!places.save(place,index+1,scenes.length,document.title.split('|')[0].trim(),{index:index,href:location.pathname+'#scene-'+value}))throw Error();
    if(localStorage.getItem(key)!==null)localStorage.removeItem(key);
   }else{
    if(!explicit&&localStorage.getItem(key)===null){
     memoryState(null,'The saved scene was cleared in another tab.');return
    }
    localStorage.setItem(key,value);
   }
   memoryState(value)
  }catch(e){
   memoryState(savedScene(),'This browser could not save your place. The lecture is still available.')
  }
 }
 function forgetScene(){
  try{
   if(places){
    if(!places.clear(place))throw Error();
    localStorage.setItem(key,'off');
   }else localStorage.removeItem(key);
   memoryState(null,'This lecture’s saved scene was cleared.')
  }catch(e){
   memoryState(savedScene(),'This browser could not clear the saved scene. Please try again.')
  }
 }
 remember.onchange=function(){if(remember.checked)saveScene(true);else forgetScene()};
 forget.onclick=forgetScene;
 window.addEventListener('storage',function(event){
  if(places||event.key===key||event.key===null)memoryState(savedScene())
 });

 function show(message){
  scenes.forEach(function(s,i){s.hidden=single&&i!==index});
  links.forEach(function(a){
   if(sceneNumber(a.getAttribute('href'))===index)a.setAttribute('aria-current','step');
   else a.removeAttribute('aria-current')
  });
  select.value=String(index+1);view.textContent=single?'Show transcript':'Show one scene';
  prev.disabled=index===0;next.disabled=index===scenes.length-1;
  follow.setAttribute('aria-pressed',String(mode==='silent'));
  if(window.dispatchEvent)window.dispatchEvent(new CustomEvent('hallscene',{detail:index}));
  stop.disabled=!mode;
  var label=message||(mode==='silent'?'Following silently.':single?'Single scene.':'Full transcript.');
  status.textContent=label+' Scene '+(index+1)+' of '+scenes.length+' · '+lessons[index].heading
 }
 function clearTimer(){if(timer!==null)clearTimeout(timer);timer=null}
 function halt(){
  run++;mode='';clearTimer();
 }
 function finish(message){halt();show(message||'Stopped.')}
 function hidden(){return document.hidden||document.visibilityState==='hidden'}
 function usable(token){
  if(token!==run||!mode)return false;
  if(hidden()){finish();return false}
  return true
 }
 function advance(token){
  if(!usable(token))return;
  if(index+1===scenes.length){finish('End of lecture.');return}
  index++;saveScene();show();scenes[index].scrollIntoView?.({block:"start"});play(token)
 }
 function play(token){
  if(!usable(token))return;
  var wpm=/^(100|140|180)$/.test(pace.value)?+pace.value:140;
  timer=setTimeout(function(){advance(token)},Math.ceil(60000*lessons[index].words/wpm))
 }
 function start(kind){
  if(mode===kind){finish();return}
  halt();
  if(hidden()){show('Return to this tab to start.');return}
  single=true;mode=kind;show();saveScene();play(run)
 }
 function choose(i,player){
  if(i<0||i>=scenes.length||i%1!==0)return;
  halt();index=i;if(player)single=true;
  show();saveScene()
 }
 prev.onclick=function(){choose(index-1,true)};
 next.onclick=function(){choose(index+1,true)};
 select.onchange=function(){choose(Number(select.value)-1,true)};
 view.onclick=function(){
  halt();single=!single;show();
  if(single)saveScene();
  else if(scenes[index].scrollIntoView){
   scenes[index].focus?.({preventScroll:true});
   scenes[index].scrollIntoView({block:'start'})
  }
 };
 follow.onclick=function(){start('silent')};
 stop.onclick=function(){finish()};
 pace.onchange=function(){
  if(mode==='silent'){halt();start('silent')}
 };
 links.forEach(function(a){
  a.addEventListener('click',function(event){
   if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button>0)return;
   // Reveal the target before the browser follows even an unchanged fragment.
   choose(sceneNumber(a.getAttribute('href')),false)
  })
 });
 window.addEventListener('hashchange',function(){
  var i=sceneNumber(location.hash);
  if(i<0){if(mode)finish();return}
  var reveal=scenes[i].hidden;
  choose(i,false);
  if(reveal&&scenes[i].scrollIntoView)scenes[i].scrollIntoView()
 });
 function leave(){if(mode)finish()}
 window.addEventListener('pagehide',leave);
 document.addEventListener('visibilitychange',function(){if(hidden())leave()});
 window.addEventListener('pageshow',function(e){if(e.persisted){leave();memoryState(savedScene())}});
 // Selecting a scene in the transcript also moves an enabled bookmark.
 scenes.forEach(function(scene,i){
  scene.addEventListener('focusin',function(){
   if(single||i===index)return;
   halt();index=i;show();saveScene();
  })
 });
 var saved=savedScene(),linked=sceneNumber(location.hash);
 index=linked>=0?linked:saved?Number(saved)-1:0;
 memoryState(saved);show();control('controls').hidden=false
})();
