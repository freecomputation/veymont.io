(function(){
 'use strict';
 const codec=window.VeymontStudent,form=document.getElementById('ot-check');
 const panel=document.querySelector('.ot-continue'),status=document.getElementById('ot-status');
 const warning='Your mark could not be saved. Check this browser’s storage and try again.';
 let recorded;
 function show(){
  try{
   const {old}=codec.load();
   if(form){
    const now=!!old[form.dataset.n];
    if(recorded!==now)status.textContent=now?'Chapter review complete. You can practise again.':'';
    recorded=now;
    return;
   }
   const [a,z]=panel.dataset.range.split(',').map(Number);
   const count=(n,k)=>Object.keys(old).filter(id=>+id>=n&&+id<n+k).length;
   for(const cell of document.querySelectorAll('[data-ot-book]')){
    const [first,length]=cell.dataset.otBook.split(',').map(Number);
    cell.textContent=count(first,length)+' of '+length+' complete';
   }
   for(const cell of document.querySelectorAll('[data-ot-n]')){
    const done=!!old[cell.dataset.otN];
    const label=cell.getAttribute('aria-label').replace(/ · Reviewed$/,'');
    cell.classList.toggle('finished',done);
    if(done)cell.title='Reviewed';else cell.removeAttribute('title');
    cell.setAttribute('aria-label',label+(done?' · Reviewed':''));
   }
   let next=a;while(next<a+z&&old[next])next++;
   status.textContent=count(a,z)+' of '+z+' chapter reviews complete. Choose any chapter. These reviews are separate from diploma requirements.';
   const link=document.getElementById('ot-next');
   if(next>=a+z){link.textContent='Review your progress';link.href='/my-study/portal#transcript';return}
   for(const [id,name,n] of JSON.parse(panel.dataset.books)){
    if(next>n){next-=n;continue}
    link.href='/old-testament/'+id+'/'+next;
    link.textContent=(count(a,z)?'Continue with ':'Begin ')+(id==='psalms'?'Psalm':name)+' '+next;
    break;
   }
  }catch{recorded=undefined;status.textContent=warning}
 }
 if(!status)return;
 show();
 if(form)form.onsubmit=e=>{
  e.preventDefault();
  if(form.elements.choice.value!==form.dataset.correct){
   const verse=form.dataset.verse;
   status.textContent=verse==='1'?'Read verse 1 and the words that follow. Then try again.':'Read verse '+verse+' and the words just before it. Then try again.';
   return;
  }
  try{codec.save({old:{[form.dataset.n]:Date.now()}});recorded=true;status.textContent='Correct. Your chapter review is recorded.'}
  catch{status.textContent='Correct. '+warning}
 };
 for(const event of ['pageshow','storage','veymont:student-sync'])window.addEventListener(event,show);
})();
