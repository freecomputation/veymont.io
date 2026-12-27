/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
 'use strict';
 var root=document.getElementById('lecture');
 function control(id){return document.getElementById('lecture-'+id)}
 if(!root||!control('controls')||!/^(waters|voyage)$/.test(root.dataset.slug))return;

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
 var follow=control('follow'),read=control('read'),stop=control('stop'),pace=control('pace');
 var status=control('status'),voiceInfo=control('voice');
 var remember=control('remember'),forget=control('forget'),memory=control('memory');
 var key='veymont-lecture-'+root.dataset.slug;
 var index=0,single=false,mode='',timer=null,utterance=null,run=0,synth=null;
 lessons.forEach(function(s,i){
  var option=document.createElement('option');
  option.value=String(i+1);option.textContent=(i+1)+' · '+s.heading;select.appendChild(option)
 });
 function sceneNumber(hash){
  var match=/^#scene-([1-9]\d*)$/.exec(hash);
  return match&&+match[1]<=scenes.length?+match[1]-1:-1
 }

 // The presence of this lecture's one scene number is the opt-in.
 function memoryState(value,message){
  remember.checked=!!value;forget.disabled=!value;
  memory.textContent=message||(value?'Scene '+value+' is saved in this browser.':'')
 }
 function savedScene(){
  try{
   var value=localStorage.getItem(key);
   return sceneNumber('#scene-'+value)>=0?value:null
  }catch(e){return null}
 }
 function saveScene(explicit){
  if(!explicit&&!remember.checked)return;
  var value=String(index+1);
  try{
   if(!explicit&&localStorage.getItem(key)===null){
    memoryState(null,'The saved scene was cleared in another tab.');return
   }
   localStorage.setItem(key,value);
   memoryState(value)
  }catch(e){
   memoryState(savedScene(),'This browser could not save your place. The lecture is still available.')
  }
 }
 function forgetScene(){
  try{
   localStorage.removeItem(key);
   memoryState(null,'This lecture’s saved scene was cleared.')
  }catch(e){
   memoryState(true,'This browser could not clear the saved scene. Please try again.')
  }
 }
 remember.onchange=function(){if(remember.checked)saveScene(true);else forgetScene()};
 forget.onclick=forgetScene;
 window.addEventListener('storage',function(event){
  if(event.key===key||event.key===null)memoryState(savedScene())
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
  read.setAttribute('aria-pressed',String(mode==='voice'));
  stop.disabled=!mode;
  var label=message||(mode==='silent'?'Following silently.':mode==='voice'?'Reading aloud.':single?'Single scene.':'Full transcript.');
  status.textContent=label+' Scene '+(index+1)+' of '+scenes.length+' · '+lessons[index].heading
 }
 function clearTimer(){if(timer!==null)clearTimeout(timer);timer=null}
 function halt(){
  // An old voice can report completion after cancellation or another start.
  run++;mode='';clearTimer();
  if(utterance){
   utterance.onend=utterance.onerror=null;utterance=null;
   try{synth.cancel()}catch(e){/* The device may already have stopped. */}
  }
 }
 function finish(message){halt();show(message||'Stopped.')}
 function hidden(){return document.hidden||document.visibilityState==='hidden'}
 function usable(token){
  if(token!==run||!mode)return false;
  if(hidden()){finish();return false}
  return true
 }
 function localVoice(){
  try{
   if(!synth||typeof window.SpeechSynthesisUtterance!=='function'||
     typeof synth.speak!=='function'||typeof synth.cancel!=='function')return null;
   return Array.from(synth.getVoices()).find(function(v){
    return v&&v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang)
   })||null
  }catch(e){return null}
 }
 function voices(){
  read.disabled=!localVoice();
  voiceInfo.textContent=read.disabled?
   'No local English voice is available. Follow silently or read the transcript.':
   'Read aloud uses a computer voice on this device. Only the lesson text is spoken.';
  if(read.disabled&&mode==='voice')finish('Local narration stopped.')
 }
 try{
  synth=window.speechSynthesis;
  if(synth&&synth.addEventListener)synth.addEventListener('voiceschanged',voices)
 }catch(e){synth=null}
 voices();

 function advance(token){
  if(!usable(token))return;
  if(index+1===scenes.length){finish('End of lecture.');return}
  index++;saveScene();show();play(token)
 }
 function voiceFailure(){finish('The device could not read this scene. You can follow silently.')}
 // Short utterances keep long paragraphs usable on devices with speech limits.
 function speak(token,text){
  if(!usable(token))return;
  var voice=localVoice();
  if(!voice){voices();return}
  try{
   if(synth.speaking||synth.pending||synth.paused){
    finish('Another reading is active. Stop it before starting this lecture.');return
   }
   var cut=text.length;
   if(cut>220){
    var end=text.slice(0,220).search(/[.!?]\s+[^.!?]*$/);
    cut=end>=0?end+1:text.lastIndexOf(' ',220);
    if(cut<1)cut=220
   }
   var remaining=text.slice(cut).trim();
   var speech=new window.SpeechSynthesisUtterance(text.slice(0,cut));
   speech.voice=voice;speech.lang=voice.lang;
   if(!speech.voice||speech.voice.localService!==true){voiceFailure();return}
   utterance=speech;
   speech.onerror=function(){if(utterance===speech&&token===run)voiceFailure()};
   speech.onend=function(){
    if(utterance!==speech||!usable(token))return;
    utterance=null;clearTimer();
    timer=setTimeout(function(){
     if(remaining)speak(token,remaining);else advance(token)
    },remaining?80:450)
   };
   timer=setTimeout(function(){if(token===run&&utterance===speech)voiceFailure()},90000);
   synth.speak(speech)
  }catch(e){voiceFailure()}
 }
 function play(token){
  if(!usable(token))return;
  if(mode==='voice'){speak(token,lessons[index].text);return}
  var wpm=/^(100|140|180)$/.test(pace.value)?+pace.value:140;
  timer=setTimeout(function(){advance(token)},Math.ceil(60000*lessons[index].words/wpm))
 }
 function start(kind){
  if(mode===kind){finish();return}
  halt();
  if(hidden()){show('Return to this tab to start.');return}
  if(kind==='voice'&&!localVoice()){voices();return}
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
 read.onclick=function(){start('voice')};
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
 window.addEventListener('pageshow',function(e){if(e.persisted){leave();memoryState(savedScene());voices()}});
 var saved=savedScene(),linked=sceneNumber(location.hash);
 index=linked>=0?linked:saved?Number(saved)-1:0;
 memoryState(saved);show();control('controls').hidden=false
})();
