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
 const count=leaves.length,links=[null],title=by('chapter').textContent;
 let current=0;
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
  current=0;book.hidden=true;main.classList.remove('f-study');place();
  open.setAttribute('aria-expanded','false');
  if(focus){links[n].focus({preventScroll:true});by('v'+n).scrollIntoView({block:'nearest'})}
 }
 function show(n,focus=true,save=true){
  if(!leaves[n-1])return;
  if(current){
   links[current].setAttribute('aria-expanded','false');
   by('v'+current).classList.remove('f-chosen');
   leaves[current-1].hidden=true;
  }
  current=n;
  panels.forEach(p=>p.open=false);
  if(save)linkTo(n);
  main.classList.add('f-study');book.hidden=false;place();
  const v=by('v'+n),entry=leaves[n-1];
  entry.hidden=false;
  v.classList.add('f-chosen');
  links[n].setAttribute('aria-expanded','true');
  open.setAttribute('aria-expanded','true');
  turn.querySelector('span').textContent=n+' of '+count;
  prev.disabled=n===1;next.disabled=n===count;
  book.querySelector('.f-pin').scrollTop=0;
  if(focus)entry.focus({preventScroll:true});
  const pos=v.getBoundingClientRect();
  if(narrow.matches||pos.top<12||pos.bottom>innerHeight-50||(!narrow.matches&&book.getBoundingClientRect().top>innerHeight*.39)){
   v.scrollIntoView({block:'start'});
  }
 }
 leaves.forEach((entry,i)=>{
  const n=i+1,link=document.createElement('a');
  entry.hidden=true;
  link.className='f-pen';link.href='#comment-'+n;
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
  more.type='button';more.className='f-tray-link';more.textContent='Open verse commentary';
  by('tray-verse').after(more);
  more.onclick=()=>{
   const n=+tools.dataset.verse;
   by('close-margin').click();
   if(!tools.open)show(n);
  };
 }
 window.addEventListener('hashchange',hash);
 hash();
})();
