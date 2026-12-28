(()=>{
 'use strict';
 const source=document.getElementById('daily-data');
 if(!source)return;
 let data;
 try{data=JSON.parse(source.textContent);}catch{return;}
 if(data?.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||data.path!=='/daily?date='+data.date||
  typeof data.copyText!=='string'||typeof data.downloadText!=='string'||data.timeZone!=='America/Chicago')return;
 const actions=document.querySelector('[data-daily-actions]'),status=document.getElementById('daily-status');
 if(!actions||!status)return;
 const panel=document.getElementById('daily-copy-panel'),copyField=document.getElementById('daily-copy-text');
 const notice=document.getElementById('daily-new-day');
 const permanent=new URL(data.path,window.location.origin).href;
 let returnFocus=null;
 const say=text=>{status.textContent=text;};
 function manualCopy(text){
  if(!panel||!copyField){say('Copy is unavailable in this browser. You can select the passage directly.');return;}
  copyField.value=text;panel.hidden=false;copyField.focus();copyField.select();
  say('The text is selected. Use your device’s copy command.');
 }
 async function copy(text,message){
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
   await navigator.clipboard.writeText(text);
   say(message);
  }catch{manualCopy(text);}
 }
 async function share(){
  if(typeof navigator.share==='function'){
   try{await navigator.share({title:'Veymont · '+data.reference,text:data.copyText,url:permanent});say('Sharing finished.');return;}
   catch(error){if(error?.name==='AbortError'){say('Sharing cancelled.');return;}}
  }
  await copy(permanent,'Permanent reading link copied.');
 }
 function download(){
  let objectUrl;
  try{
   objectUrl=URL.createObjectURL(new Blob([data.downloadText],{type:'text/plain;charset=utf-8'}));
   const anchor=document.createElement('a');anchor.href=objectUrl;anchor.download='veymont-daily-'+data.date+'.txt';
   anchor.hidden=true;document.body.append(anchor);anchor.click();anchor.remove();
   say('The text file has been prepared for download.');
  }catch{say('This browser could not create a download. Use Copy KJV text or Print.');}
  finally{if(objectUrl)setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);}
 }
 for(const button of actions.querySelectorAll('button[data-daily-action]')){
  if(button.dataset.dailyAction==='share'&&typeof navigator.share!=='function')button.textContent='Copy reading link';
  button.addEventListener('click',async()=>{
   if(button.disabled)return;
   returnFocus=button;button.disabled=true;button.setAttribute('aria-busy','true');
   try{
    switch(button.dataset.dailyAction){
     case 'copy':await copy(data.copyText,'KJV passage and reference copied.');break;
     case 'share':await share();break;
     case 'download':download();break;
     case 'print':window.print();break;
    }
   }catch{say('That action could not be completed. The reading remains available on this page.');}
   finally{button.disabled=false;button.removeAttribute('aria-busy');}
  });
 }
 function closeCopy(){if(panel)panel.hidden=true;if(returnFocus)returnFocus.focus();}
 document.getElementById('daily-copy-close')?.addEventListener('click',closeCopy);
 panel?.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeCopy();}});
 actions.hidden=false;

 // A page already being read stays put when Chicago reaches a new date.
 // The notice offers the next reading without moving focus or navigating.
 function checkDate(){
  if(!notice||data.date!==data.today||document.visibilityState==='hidden')return;
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:data.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(part=>[part.type,part.value]));
  notice.hidden=`${parts.year}-${parts.month}-${parts.day}`===data.date;
 }
 checkDate();
 let dateTimer=setInterval(checkDate,60000);
 document.addEventListener('visibilitychange',checkDate);
 window.addEventListener('focus',checkDate);
 window.addEventListener('pagehide',()=>clearInterval(dateTimer));
 window.addEventListener('pageshow',()=>{clearInterval(dateTimer);dateTimer=setInterval(checkDate,60000);checkDate();});

 // Native details are closed for a calm first view, but the printed reading
 // includes its context, reflection, and cross-reference.
 const notes=[...document.querySelectorAll('[data-daily-notes]')];
 let printState=null;
 window.addEventListener('beforeprint',()=>{if(printState)return;printState=notes.map(note=>note.open);notes.forEach(note=>{note.open=true;});});
 window.addEventListener('afterprint',()=>{if(!printState)return;notes.forEach((note,i)=>{note.open=printState[i];});printState=null;});
})();
