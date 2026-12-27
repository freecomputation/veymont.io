// This page only reads the existing place markers. It never opens a notebook entry.
(function(){
 'use strict';
 const by=id=>document.getElementById(id);
 const page=by('my-study');
 if(!page)return;
 const canon=JSON.parse(page.dataset.canon),titles=JSON.parse(page.dataset.lessons);
 const parts=['Outline','First reading','Second reading','Third reading','Exercise'];
 const keys=['chapter','close-location','study-location','guided'];
 let unavailable=false;
 function read(key){
  let raw;
  try{raw=localStorage.getItem('veymont-'+key)}catch{unavailable=true;return null}
  try{return raw&&JSON.parse(raw)}catch{return null}
 }
 function place(path,type){
  if(typeof path!=='string')return;
  const m=/^\/(bible|courses|close-reading)\/([a-z0-9-]+)\/(paper|[1-9]\d{0,2})(?:\/([1-4]))?$/.exec(path);
  if(!m||m[1]!==type||m[4]&&type!=='close-reading')return;
  const book=canon.find(b=>b[0]===m[2]);
  if(!book)return;
  if(m[3]==='paper')return type==='courses'?{label:book[1]+' · Final paper'}:null;
  const c=Number(m[3]),size=book[2][c-1];
  if(!size||type==='close-reading'&&c>book[3])return;
  return {label:(book[0]==='psalms'?'Psalm':book[1])+' '+c,size,part:parts[m[4]||0],slug:book[0]+'-'+c};
 }
 function lesson(s){
  if(!s||!Number.isInteger(s.last)||s.last<1||s.last>titles.length||!s.lessons||typeof s.lessons!=='object'||Array.isArray(s.lessons))return;
  if(!Object.keys(s.lessons).every(k=>/^[1-9]\d*$/.test(k)&&+k<=titles.length&&[0,1,2,3].includes(s.lessons[k])))return;
  const first=titles.findIndex((_,i)=>s.lessons[i+1]!==3)+1;
  if(!first)return ['Every lesson complete','/guided','Review'];
  const next=s.last<titles.length&&s.lessons[s.last+1]!==3?s.last+1:first;
  const n=s.lessons[s.last]===3?next:s.last;
  return [titles[n-1]+' · Question '+((s.lessons[n]||0)+1)+' of 3','/guided/'+n,'Continue'];
 }
 const original={};
 ['guided','course','close'].forEach(id=>{
  original[id]=[by('ms-'+id+'-info').textContent,by('ms-'+id).getAttribute('href'),'Begin'];
 });
 const lead=by('ms-intro').textContent,notice=by('ms-local').firstChild.nodeValue;
 function refresh(){
  unavailable=false;
  const [bible,close,course,practice]=keys.map(read);
  const reading=place(bible&&bible.url,'bible'),detailed=place(close,'close-reading'),
        book=place(course&&course.url,'courses'),guided=lesson(practice);
  const current={
   guided,
   course:book&&[book.label,course.url,'Continue'],
   close:detailed&&[detailed.label+' · '+detailed.part,close,'Continue']
  };
  for(const id of Object.keys(original)){
   const [line,url,action]=current[id]||original[id],link=by('ms-'+id);
   by('ms-'+id+'-info').textContent=line;
   link.href=url;link.textContent=action;
   link.setAttribute('aria-label',action+' '+link.previousElementSibling.firstElementChild.textContent+' · '+line);
  }
  const saved=reading||detailed||book||guided;
  by('ms-welcome').textContent=saved?'Welcome back':'Welcome to Veymont';
  const bibleLink=by('ms-bible'),sermon=by('ms-prepare');
  sermon.hidden=!reading;
  if(reading){
   const a=bible.verse,z=bible.last;
   const verse=Number.isInteger(a)&&a>0&&a<=reading.size?a:0;
   const range=verse?String(verse)+(Number.isInteger(z)&&z>verse&&z<=reading.size?'-'+z:''):'';
   const ref=reading.label+(range?':'+range.replace('-','–'):'');
   by('ms-intro').textContent='Your Bible is open at '+ref+'.';
   bibleLink.href=bible.url+(range?'#v'+range:'');bibleLink.textContent='Return to '+ref;
   sermon.href='/sermons#text-'+reading.slug+(range?'-v'+range:'');sermon.textContent='Prepare a sermon on '+ref;
  }else{
   by('ms-intro').textContent=unavailable?'Choose a passage or a short lesson to begin.':saved?'Your studies are ready whenever you are.':lead;
   bibleLink.href='/bible';bibleLink.textContent='Open the Bible';
  }
  by('ms-local').firstChild.nodeValue=unavailable?'This browser can’t show saved places. ':notice;
 }
 refresh();
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{if(!e.key||keys.some(k=>'veymont-'+k===e.key))refresh()});
 const pairs=by('ms-pairs').children,picker=by('ms-picker');
 let cursor=0;
 function turn(direction){
  pairs[cursor].hidden=true;
  cursor=(cursor+direction+pairs.length)%pairs.length;
  pairs[cursor].hidden=false;
  by('ms-position').textContent=(cursor+1)+' of '+pairs.length;
 }
 picker.firstElementChild.onclick=()=>turn(-1);
 picker.lastElementChild.onclick=()=>turn(1);
 turn(0);picker.hidden=false;
})();
