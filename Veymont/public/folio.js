// The reader and verse tray keep ownership of the KJV text. A single set of
// commentary pages moves into the margin or below a verse on small screens.
(function(){
 'use strict';
 const by=id=>document.getElementById(id);
 const main=by('main'),chapter=by('scripture'),book=by('commentary');
 const panels=Array.from(main.querySelectorAll('.f-compass>details'));
 panels.forEach(panel=>{
  panel.ontoggle=()=>{if(panel.open)panels.forEach(p=>{if(p!==panel)p.open=false})};
  panel.onkeydown=e=>{if(e.key==='Escape'){panel.open=false;panel.querySelector('summary').focus()}};
 });
 if(!chapter)return;
 const initial=chapter.querySelector('#v1 [data-word="0"]');
 if(initial&&/^[A-Za-z]/.test(initial.textContent)&&!initial.closest('.christ')){
  const cap=document.createElement('span'),text=initial.textContent;
  cap.className='f-initial';cap.textContent=text[0];initial.replaceChildren(cap,text.slice(1));
 }
 if(!book)return;
 const leaves=Array.from(book.querySelectorAll('.f-leaf')),open=main.querySelector('.f-open');
 const spread=book.parentElement,turn=book.querySelector('.f-turn'),close=book.querySelector('[data-done-notes]');
 const prev=turn.querySelector('[data-step="-1"]'),next=turn.querySelector('[data-step="1"]');
 const narrow=window.matchMedia('(max-width: 960px)'),tools=by('margin');
 const {volume,number}=book.dataset;
 const choices=Array.from(main.querySelectorAll('[data-source-choice]'));
 const other=by('reading-source'),builtIn=leaves.length>0;
 const count=chapter.querySelectorAll(':scope > p[id^="v"]').length,links=[null],title=by('chapter').textContent;
 const urls={
  veymont:'/bible/'+volume+'/'+number,
  preacher:'/bibliography/homiletic/'+volume+'/'+number,
  luther:'/bibliography/read/pg-1549',
  spurgeon:'/bibliography/treasury/'+number
 };
 const cache=new Map();
 let current=0,source='veymont',revision=0;
 const psalm=volume==='psalms',gal=volume==='galatians';
 const preference=psalm?'vm-commentary-psalms':gal?'vm-commentary-galatians':'vm-commentary';
 try{
  const saved=localStorage.getItem(preference)||localStorage.getItem('vm-commentary');
  if(saved&&choices.some(select=>Array.from(select.options).some(option=>option.value===saved)))source=saved;
 }catch{}
 function pick(value,write){
  source=value;
  let status='';
  if(write)try{
   localStorage.setItem(preference,value);
   status=gal?'Saved for Galatians in this browser.':psalm?'Saved for Psalms in this browser.':'Saved in this browser.';
  }catch{status='For this page only. Browser storage is unavailable.'}
  choices.forEach(s=>{
   s.value=source;s.parentElement.hidden=false;
   s.parentElement.querySelector('small').textContent=status;
  });
  if(current){
   display(current,false);
   if(!narrow.matches)align(current);
  }
 }
 choices.forEach(s=>s.onchange=()=>pick(s.value,true));
 by('reset-view').addEventListener('click',()=>{
  try{localStorage.removeItem('vm-commentary-galatians');localStorage.removeItem('vm-commentary-psalms');localStorage.removeItem('vm-commentary')}catch{}
  pick('veymont',false);
 });
 pick(source,false);
 function add(parent,tag,value,cls){
  const el=document.createElement(tag);el.textContent=value;
  if(cls)el.className=cls;
  parent.appendChild(el);return el;
 }
 function contextLink(label,href){add(other,'a',label,'f-context').href=href}
 function textRows(parent,paragraphs){
  let index=0;
  function reveal(){
   const end=Math.min(paragraphs.length,index+6);
   for(;index<end;index++)add(parent,'p',paragraphs[index]);
  }
  reveal();
  if(index<paragraphs.length){
   const more=add(parent,'button','Read more of this passage','f-more');
   more.type='button';
   more.onclick=()=>{
    const start=parent.lastElementChild;
    more.remove();reveal();
    if(index<paragraphs.length)parent.appendChild(more);
    const first=start.nextElementSibling;
    first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({block:'nearest'});
   };
  }
 }
 async function display(n,focus){
  const seq=++revision,local=source==='veymont',entry=local&&builtIn?leaves[n-1]:other;
  other.hidden=entry!==other;
  if(builtIn)leaves[n-1].hidden=entry!==leaves[n-1];
  book.querySelector('.f-pin').scrollTop=0;
  entry.hidden=false;
  if(focus)entry.focus({preventScroll:true});
  book.querySelector('.f-note-top h2').textContent=entry===other?'Commentary':'Verse commentary';
  if(entry!==other)return;
  const key=source,url=urls[key],psalms=key==='spurgeon',luther=key==='luther';
  other.replaceChildren();
  add(other,'a',title+':'+n,'f-reference').href='#v'+n;
  add(other,'h3',local?'Veymont passage study':luther?'Commentary on Galatians':psalms?'The Treasury of David':'The Preacher’s Complete Homiletical Commentary');
  if(!local)add(other,'p',(luther?'Martin Luther · Translated by Theodore Graebner · Project Gutenberg #1549':psalms?'C. H. Spurgeon · Marshall Brothers edition':'SermonIndex edition · Various authors')+'. Historical commentary. Check quotations against the KJV.','f-origin');
  const status=add(other,'p','Opening the reading…','f-origin');status.setAttribute('role','status');
  try{
   if(!cache.has(key)){
    const task=fetch(url+'?reader=passages'+(luther?'&chapter='+number:''),{credentials:'same-origin'}).then(res=>{
     if(!res.ok)throw Error('unavailable');
     return res.json();
    }).catch(err=>{cache.delete(key);throw err});
    cache.set(key,task);
   }
   const rows=await cache.get(key);
   if(seq!==revision||current!==n)return;
   const hits=rows.filter(r=>r.a>0&&r.a<=n&&r.z>=n);
   status.textContent=hits.length?'':'This edition has no separate entry covering this verse.';
   if(hits.length)status.remove();
   for(const row of hits){
    const ref=title+':'+row.a+(row.a!==row.z?'–'+row.z:'');
    const section=add(other,'div','','f-passage');
    add(section,'h4',ref+(row.title?' · '+row.title:''),'f-range');
    textRows(section,row.paragraphs);
    if(local&&row.compare)contextLink('Compare '+row.compare.name,row.compare.href);
    if(local&&row.study)contextLink('Read the full study of '+ref,row.study);
    if(row.anchor)contextLink('Open the full edition at '+ref,url+(luther?'?paragraph='+row.anchor:'')+'#'+row.anchor);
   }
   if(!narrow.matches&&book.getBoundingClientRect().top<0)align(n);
   if(local){
    if(by('watch-compare'))contextLink('Watch with '+title+':'+n,'#watch-v'+n);
    contextLink('My notes on '+title+':'+n,'#note-v'+n);
    contextLink('Open the chapter study','/courses/'+volume+'/'+number);
   }
   else if(!hits.length)contextLink('Check the chapter in the library',url);
  }catch{
   if(seq!==revision||current!==n)return;
   status.textContent='This reading is unavailable here. Try again or select another commentary.';
   const retry=add(other,'button','Try again','f-more');retry.type='button';retry.onclick=()=>display(n,true);
   if(!local)contextLink('View the library record',url);
  }
 }
 function place(){
  if(!current||!narrow.matches){if(book.parentElement!==spread)spread.appendChild(book)}
  else by('v'+current).after(book);
 }
 function linkTo(n){
  try{history.replaceState(history.state,'','#'+(n?'comment-'+n:'v'+current))}catch{}
 }
 function hide(focus){
  if(!current)return;
  const n=current;
  if(location.hash==='#comment-'+n)linkTo(0);
  links[n].setAttribute('aria-expanded','false');
  by('v'+n).classList.remove('f-chosen');
  if(builtIn)leaves[n-1].hidden=true;
  if(indexLinks[n-1])indexLinks[n-1].removeAttribute('aria-current');
  revision++;current=0;book.hidden=true;main.classList.remove('f-study');place();
  open.setAttribute('aria-expanded','false');
  if(focus){links[n].focus({preventScroll:true});by('v'+n).scrollIntoView({block:'nearest'})}
 }
 function show(n,focus=true,save=true){
  if(!Number.isInteger(n)||n<1||n>count)return;
  if(current){
   links[current].setAttribute('aria-expanded','false');
   by('v'+current).classList.remove('f-chosen');
   if(builtIn)leaves[current-1].hidden=true;
  }
  if(indexLinks[current-1])indexLinks[current-1].removeAttribute('aria-current');
  if(indexLinks[n-1])indexLinks[n-1].setAttribute('aria-current','true');
  current=n;
  panels.forEach(p=>p.open=false);
  if(save)linkTo(n);
  main.classList.add('f-study');book.hidden=false;place();
  const v=by('v'+n);
  v.classList.add('f-chosen');
  links[n].setAttribute('aria-expanded','true');
  open.setAttribute('aria-expanded','true');
  turn.querySelector('span').textContent=n+' of '+count;
  prev.disabled=n===1;next.disabled=n===count;
  display(n,focus);
  align(n);
 }
 // A sticky column stops at the bottom of its spread. For the last few
 // verses leave enough of the spread in view to show the commentary title.
 // Set the same inset on the hash target for the browser's own anchor jump.
 function align(n){
  const v=by('v'+n),link=links[n];
  if(narrow.matches){v.scrollIntoView({block:'start'});return}
  const panel=book.getBoundingClientRect(),pos=link.getBoundingClientRect();
  const remaining=spread.getBoundingClientRect().bottom-pos.top;
  const inset=panel.height+parseFloat(getComputedStyle(book).marginBottom)+16-remaining;
  link.style.setProperty('--f-inset',Math.max(0,inset)+'px');
  if(pos.top<12||pos.bottom>innerHeight-12||panel.top<0||panel.top>innerHeight*.39){
   link.scrollIntoView({block:'start',inline:'nearest'});
  }
 }
 for(let i=0;i<count;i++){
  const n=i+1,link=document.createElement('a');
  // Without JavaScript a fragment lands on the full note. In the two-column
  // reader the note can be sticky. Move the fragment to its verse so the
  // browser's own jump after layout keeps Scripture in view as well.
  if(builtIn){leaves[i].hidden=true;leaves[i].removeAttribute('id')}
  link.id='comment-'+n;
  link.className='f-pen';link.href='#'+link.id;
  link.setAttribute('aria-label','Read commentary on '+title+':'+n);
  link.title='Verse '+n+' commentary';
  link.setAttribute('aria-expanded','false');
  link.setAttribute('aria-controls','commentary');
  link.innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7C9 5 6 4 2 5v13c4-1 7 0 10 2 3-2 6-3 10-2V5c-4-1-7 0-10 2v13M5 9l4 1m-4 2 4 1m6-3 4-1m-4 4 4-1"/></svg>';
  link.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();if(current===n)hide(true);else show(n);
  };
  by('v'+n).querySelector('sup').appendChild(link);links.push(link);
 }
 // A direct choice also works when the fragment already points to this note.
 const indexLinks=Array.from(main.querySelectorAll('.f-outline nav a'));
 indexLinks.forEach((anchor,i)=>{
  anchor.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   show(i+1);
  });
 });
 function verseFromHash(){return +(location.hash.match(/^#(?:v|note-v)(\d+)/)?.[1]||1)}
 function hash(){
  const n=+(location.hash.match(/^#comment-(\d+)$/)?.[1]||0);
  if(links[n])show(n,false,false);
  else hide(false);
  open.href='#comment-'+(links[verseFromHash()]?verseFromHash():1);
 }
 book.hidden=true;turn.hidden=false;close.hidden=false;
 open.setAttribute('aria-expanded','false');
 open.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(current)hide(true);else show(links[verseFromHash()]?verseFromHash():1);
 };
 close.onclick=()=>hide(true);
 next.onclick=()=>show(current+1);prev.onclick=()=>show(current-1);
 book.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();hide(true)}};
 if(narrow.addEventListener)narrow.addEventListener('change',place);
 else narrow.addListener(place);
 if(tools){
  const more=document.createElement('button');
  more.type='button';more.className='f-tray-link';more.textContent='Open commentary';
  by('tray-verse').after(more);
  more.onclick=()=>{
   const n=+tools.dataset.verse;
   by('close-margin').click();
   if(!tools.open)show(n);
  };
 }
 window.addEventListener('hashchange',hash);
 book.addEventListener('readingopen',event=>show(event.detail,false,false));
 hash();
})();
