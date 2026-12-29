// No network requests for searches, handwritten work, or practice answers.
(() => {
 'use strict';
 const one=(q,p=document)=>p.querySelector(q),all=(q,p=document)=>Array.from(p.querySelectorAll(q));
 const places=window.VeymontResume;
 const finder=one('[data-finder]');
 if(finder?.hasAttribute('data-pulpit'))pulpitSearch(finder,one,all);
 else if(finder){
  finder.hidden=false;
  const query=one('input',finder),filters=all('select',finder),rows=all('[data-result]');
  const clean=t=>t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const words=node=>clean(node.textContent+' '+(node.dataset.search||''));
  const cache=rows.map(row=>[row,words(row),all('a[data-search]',row).map(a=>[a,words(a)])]);
  function filter(){
   const terms=clean(query.value).split(' ').filter(Boolean);
   let count=0;
   for(const [row,title,parts] of cache){
    let hit=terms.every(t=>title.includes(t));
    for(const [part,text] of parts) {
     part.hidden=!(hit||terms.every(t=>text.includes(t)));
    }
    if(parts.length){
     one('details',row).open=terms.length>0&&parts.some(([a])=>!a.hidden);
     hit=hit||parts.some(([a])=>!a.hidden);
    }
    row.hidden=!hit||filters.some(filter=>filter.value&&filter.value!==row.dataset[filter.dataset.filter]);
    if(!row.hidden)count++;
   }
   all('[data-group]').forEach(group=>group.hidden=!one('[data-result]:not([hidden])',group));
   one('[role=status]',finder).textContent=count?count+' '+(count===1?'result':'results')+(filters.some(f=>f.dataset.filter!=='kind'&&f.value)?' · Historical readings use title and author search.':''):'No results. Clear a filter or try fewer words.';
  }
  const btn=one('[data-clear]',finder);
  if(btn){
   const reset=()=>{query.value='';filters.forEach(f=>f.value='');filter()};
   btn.onclick=()=>{reset();query.focus()};
   all('.pulpit-jumps a').forEach(a=>a.addEventListener('click',reset));
  }
  query.oninput=filter;
  filters.forEach(f=>f.onchange=filter);
  function resume(){
   for(const row of rows){
    if(!row.dataset.lecture)continue;
    const link=one('[data-resume]',row);
    try{
     const key='lecture:/watch/'+row.dataset.lecture;
     const n=places?.enabled(key)===false?null:places?.read(key)?.time??localStorage.getItem('veymont-lecture-'+row.dataset.lecture);
     link.hidden=!/^[1-6]$/.test(n);
     if(!link.hidden){link.href='/watch/'+row.dataset.lecture+'#scene-'+n;link.textContent='Resume at scene '+n}
    }catch{link.hidden=true}
   }
  }
  resume();filter();
  window.addEventListener('pageshow',()=>{resume();filter()});
  window.addEventListener('storage',resume);
  return;
 }
 const page=one('#lecture')||one('[data-manuscript]');
 if(!page)return;
 const tools=one('[data-tools]'),title=one('h1').textContent;
 tools.hidden=false;
 one('[data-print]').onclick=()=>window.print();
 one('[data-copy]').onclick=()=>{
  const blocks=[title,'Veymont · '+location.pathname];
  const paper=one('[data-manuscript]');
  if(paper)blocks.push(one('[data-ref]',paper).dataset.ref,...all('.hall-prose p,h2,h2+p',paper).map(n=>n.textContent));
  else{
   const scenes=all('.lecture-scene'),answers=[];
   for(const [i,scene] of scenes.entries()){
    const test=one('fieldset',scene);
    blocks.push((i+1)+'. '+one('h2',scene).textContent+' · '+one('[data-ref]',scene).dataset.ref,...all('.narration,.lecture-question,legend,label span',scene).map(el=>el.textContent));
    answers.push((i+1)+'. '+all('label span',test)[Number(test.dataset.answer)].textContent+' · '+one('[data-reason]',scene).textContent);
   }
   blocks.push('Answer key',...answers,'Sources',...all('#sources li').map(li=>one('a',li).textContent+' · '+one('a',li).href+' · '+one('p',li).textContent));
  }
  const url=URL.createObjectURL(new Blob([blocks.join('\n\n')+'\n'],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='Veymont-'+location.pathname.split('/').pop()+'.txt';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 };
 const mount=one('[data-music]'),music=mount?document.createElement('audio'):null;
 if(music){
  const picker=one('[data-track-list]');
  music.preload='none';music.controls=true;music.loop=true;music.src='/listen/bach-c-major.mp3';music.setAttribute('aria-label','Instrumental study music');mount.append(music);music.volume=.2;
  picker.onchange=()=>{music.pause();music.src='/listen/'+picker.value+'.mp3'};
  music.addEventListener('play',()=>stop());
 }
 for(const box of all('[data-notes]')){
  box.hidden=false;
  const area=one('textarea',box),status=one('[role=status]',box),scene=box.closest('.lecture-scene');
  const heading=title+(scene?' · '+one('h2',scene).textContent:'');
  const ref=one('[data-ref]',scene||page)?.dataset.ref||'';
  one('button',box).onclick=()=>{
   const text=area.value.trim();
   if(!text){status.textContent='Write a note first.';area.focus();return}
   try{
    const key='veymont-journal',before=localStorage.getItem(key),saved=before===null?'':JSON.parse(before);
    if(typeof saved!=='string')throw Error();
    const result=[saved,heading+(ref?' · '+ref:'')+'\n'+text].filter(Boolean).join('\n\n');
    if(result.length>120000){status.textContent='Your commonplace book is full. Copy this note before leaving.';return}
    if(before!==localStorage.getItem(key))throw Error();
    localStorage.setItem(key,JSON.stringify(result));
    area.value='';status.textContent='Added to My Notebook in this browser.';
   }catch{status.textContent='Could not add this note. Copy your text before leaving.'}
  };
 }
 const tests=all('.hall-test'),score=one('[data-score]');
 function update(){
  const checked=tests.filter(q=>q.dataset.result);
  if(score){
   score.hidden=false;
   score.textContent=checked.length+' of '+tests.length+' checked · '+checked.filter(q=>q.dataset.result==='yes').length+' correct. Practise again at any time. Answers clear when you reload.';
  }
 }
 for(const q of tests){
  const b=one('button',q),message=one('[role=status]',q),reason=one('[data-reason]',q);
  b.hidden=false;
  q.onchange=()=>{reason.hidden=true;message.textContent='';delete q.dataset.result;update()};
  b.onclick=()=>{
   const choice=one('input:checked',q);
   if(!choice){message.textContent='Choose one answer first.';return}
   const right=choice.value===q.dataset.answer;
   q.dataset.result=right?'yes':'no';reason.hidden=false;
   message.textContent=right?'Correct.':'Read again. The answer is '+all('label span',q)[+q.dataset.answer].textContent+'.';
   update();
  };
 }
 update();
 const locators=all('[data-locate]'),pins=all('[data-pin]');
 function locate(n){
  if(!locators[n])return;
  pins.forEach((pin,i)=>pin.setAttribute('visibility',i===n?'visible':'hidden'));
  locators.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  const b=locators[n];one('#locator').textContent=one('span',b).textContent+' · '+b.lastChild.textContent;
 }
 locators.forEach((b,i)=>{b.hidden=false;b.onclick=()=>locate(i)});
 all('[data-return]').forEach((a,i)=>a.addEventListener('click',()=>locate(i)));
 const current=one('#lecture-scene');
 if(current)locate(+current.value-1);
 for(const button of all('[data-verses]')){
  const [id,ch,range]=button.dataset.verses.split('/'),[from,to=from]=range.split('-').map(Number);
  const box=button.closest('[data-ref]'),target=one('[data-text]',box);
  button.hidden=false;
  button.onclick=async()=>{
   const opening=target.hidden;
   target.hidden=!opening;button.setAttribute('aria-expanded',String(opening));button.textContent=opening?'Close reading':'Read here';
   if(!opening||target.dataset.ready)return;
   target.textContent='Opening the passage…';
   try{
    const r=await fetch('/sermons/text/'+id+'/'+ch,{credentials:'omit'});
    if(!r.ok)throw Error();
    const {chapter}=await r.json();
    const fragment=document.createDocumentFragment();
    for(let n=from;n<=to;n++){
     const [line,red]=chapter[n-1],p=document.createElement('p'),number=document.createElement('sup');
     number.textContent=n+' ';p.append(number);let last=0;
     for(const [start,end] of red){
      const mark=document.createElement('b');mark.className='christ';mark.textContent=line.slice(start,end);
      p.append(line.slice(last,start),mark);last=end;
     }
     p.append(line.slice(last));fragment.append(p);
    }
    target.replaceChildren(fragment);target.dataset.ready='yes';
   }catch{target.textContent='The text could not be opened. Use the chapter link above.'}
  };
 }
 // Reuse a single user-activated player across source boundaries.
 let active=null,timer,player=null;
 function position(clip){
  const time=places?.read(clip.key)?.time;
  return Number.isFinite(time)&&time>0&&time<clip.duration-.06?time:0;
 }
 function refreshClip(clip){
  const time=position(clip);
  clip.button.textContent=time?'Resume KJV · '+places.clock(time):'Listen to KJV';
  if(clip.restart)clip.restart.hidden=!time;
 }
 function checkpoint(force){
  if(!places||!active||player.seeking)return;
  const {clip,part,start}=active,now=player.currentTime;
  if(!Number.isFinite(now)||now<=start||now>=part.end)return;
  const time=part.offset+(now-part.start);
  if(time===active.saved||(!force&&time-active.saved<2))return;
  places.save(clip.key,time,clip.duration,clip.title,{href:clip.href});
  active.saved=time;
 }
 function stop(finished=false){
  const old=active;
  if(!old)return;
  if(!finished)checkpoint(true);
  else if(places?.enabled(old.clip.key))places.clear(old.clip.key);
  active=null;clearTimeout(timer);
  player.onloadedmetadata=player.ontimeupdate=player.onended=player.onerror=player.onpause=null;
  player.pause();old.clip.button.setAttribute('aria-pressed','false');old.clip.status.textContent='';
  refreshClip(old.clip);
 }
 function fail(s){
  if(active!==s)return;
  stop();s.clip.status.textContent='Recording unavailable. Try again or open the chapter to read.';
 }
 function tick(s){
  if(active!==s||player.paused||player.seeking)return;
  clearTimeout(timer);
  if(player.currentTime>=s.part.end-.045){advance(s);return}
  checkpoint(false);
  timer=setTimeout(()=>tick(s),Math.min(250,Math.max(35,(s.part.end-player.currentTime)*950)));
 }
 function advance(s){
  if(active!==s)return;
  if(s.index+1>=s.clip.parts.length)stop(true);
  else play(s.clip,s.index+1,0);
 }
 function play(clip,index,elapsed){
  const part=clip.parts[index],start=part.start+elapsed;
  const s={clip,index,part,start,saved:part.offset+elapsed};active=s;
  clip.button.textContent='Stop reading';clip.button.setAttribute('aria-pressed','true');
  if(clip.restart)clip.restart.hidden=true;
  clip.status.textContent=part.reader+' · LibriVox';
  player.onloadedmetadata=()=>{if(active===s&&Math.abs(player.currentTime-start)>.15)player.currentTime=start};
  player.ontimeupdate=()=>tick(s);
  player.onended=()=>{if(active===s){if(player.currentTime<part.end-.75)fail(s);else advance(s)}};
  player.onpause=()=>{
   if(active!==s||!player.paused||player.ended)return;
   if(player.currentTime>=part.end-.1)advance(s);
   else stop();
  };
  player.onerror=()=>fail(s);
  try{
   player.src=part.url+'#t='+start+','+part.end;
   try{player.currentTime=start}catch{/* Seek again on metadata. */}
   player.play()?.then(()=>tick(s)).catch(()=>fail(s));
  }catch{fail(s)}
 }
 function begin(clip,restart){
  const same=active?.clip===clip;
  stop();if(same&&!restart)return;
  music?.pause();const halt=one('#lecture-stop');if(halt&&!halt.disabled)halt.click();
  if(restart)places.clear(clip.key);
  const time=restart?0:position(clip);
  let index=0;
  while(index+1<clip.parts.length&&clip.parts[index+1].offset<=time)index++;
  player??=new Audio();
  play(clip,index,time-clip.parts[index].offset);
 }
 const clips=all('[data-listen]').map(button=>{
  const box=button.closest('[data-ref]'),scene=button.closest('.lecture-scene');
  const ref=one('[data-verses]',box).dataset.verses;
  const parts=JSON.parse(button.dataset.listen);
  let duration=0;
  for(const part of parts){part.offset=duration;duration+=part.end-part.start}
  const clip={button,parts,duration,status:one('[role=status]',box),title:title+' · '+box.dataset.ref,
   key:'clip:'+location.pathname+':'+ref,href:location.pathname+(scene?'#'+scene.id:'#kjv-reading')};
  button.hidden=false;
  button.onclick=()=>begin(clip,false);
  if(places){
   if(!scene)box.id='kjv-reading';
   const restart=document.createElement('button');
   restart.type='button';restart.textContent='Start over';restart.hidden=true;
   restart.onclick=()=>begin(clip,true);
   button.after(restart);clip.restart=restart;
   refreshClip(clip);
  }
  return clip;
 });
 if(places){
  const refresh=()=>{for(const clip of clips)if(active?.clip!==clip)refreshClip(clip)};
  window.addEventListener('storage',refresh);
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint(true);else refresh()});
 }
 window.addEventListener('hallscene',e=>{locate(e.detail);stop()});
 window.addEventListener('pagehide',()=>{stop();music?.pause()});
})();


// Text and reference queries stay on this device. A verse must be inside
// an indexed span. A whole-chapter entry does not imply verse coverage.
function pulpitSearch(finder,one,all){
 const input=one('input',finder),filters=all('select',finder);
 const clean=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const bibles=Array.from(one('[data-filter="book"]',finder).options).filter(x=>x.value).map(x=>[x.value,clean(x.textContent)]);
 bibles.push(['psalms','psalm']);
 function query(){
  const s=input.value.toLowerCase().trim().replace(/\s+/g,' ');
  for(const [id,name] of bibles){
   if(!s.startsWith(name+' '))continue;
   const match=s.slice(name.length+1).match(/^([1-9]\d{0,2})(?:\s*:\s*([1-9]\d{0,2})(?:\s*[-–]\s*([1-9]\d{0,2}))?)?(?:\s+|$)/);
   if(!match)continue;
   const [,c,a,z=a]=match;
   return {id,c,a:+a,z:+z,terms:clean(s.slice(name.length+1+match[0].length))};
  }
  return {terms:clean(s)};
 }
 function row(node){
  const d=node.dataset;
  const refs=(d.readings||d.refs).split(' ').filter(Boolean).map(key=>{
   const [id,c,v='']=key.split('/'),[a,z=a]=v.split('-').map(Number);
   return {id,c,a,z};
  });
  const text=clean([node.textContent,d.topic,d.author,d.doctrine,d.type,d.search].join(' '));
  return {node,refs,text,d};
 }
 function matches({refs,text,d},q,terms,selected){
  if(q.id&&!refs.some(r=>r.id===q.id&&r.c===q.c&&(!q.a||q.a<=q.z&&q.a<=r.z&&r.a<=q.z)))return false;
  for(const [key,v] of selected){
   if(key==='book'){if(!refs.some(r=>r.id===v))return false}
   else if(key==='doctrine'){if(!d.doctrine.split('|').includes(v))return false}
   else if(key==='kind'&&v==='sermons'){if(d.kind==='history'&&d.type!=='Sermon')return false}
   else if(key==='kind'&&v.startsWith('type-')){if(d.type!==v.slice(5))return false}
   else if(d[key]!==v)return false;
  }
  return terms.every(t=>text.includes(t));
 }
 const size=40;
 const link=one('[data-results-link]',finder);
 const groups=all('[data-group]').map(section=>{
  const rows=all('[data-result]',section).map(row);
  const more=document.createElement('button');
  more.type='button';more.className='text-button pulpit-more';more.hidden=true;section.append(more);
  let visible=[],limit=size;
  const show=()=>{
   more.hidden=limit>=visible.length;
   more.textContent='Show '+Math.min(size,Math.max(0,visible.length-limit))+' more · '+visible.length.toLocaleString('en-US')+' matches';
  };
  more.onclick=()=>{
   const start=limit;limit+=size;
   for(const item of visible.slice(start,limit))item.node.hidden=false;
   show();visible[start]?.node.focus();
  };
  return (q,terms,selected)=>{
   visible=[];limit=size;
   for(const r of rows){
    const ok=matches(r,q,terms,selected);
    if(ok)visible.push(r);
    const hidden=!ok||visible.length>size;
    if(r.node.hidden!==hidden)r.node.hidden=hidden;
   }
   section.hidden=!visible.length;show();return visible.length;
  };
 });
 function filter(){
  const q=query(),terms=q.terms.split(' ').filter(Boolean);
  const selected=filters.filter(x=>x.value).map(x=>[x.dataset.filter,x.value]);
  const count=groups.reduce((n,update)=>n+update(q,terms,selected),0);
  if(link){
   const params=new URLSearchParams(selected);
   if(input.value.trim())params.set('q',input.value.trim());
   link.hidden=!count||!params.toString();
   link.href='#find?'+params;
  }
  one('[role=status]',finder).textContent=count?count.toLocaleString('en-US')+(count===1?' result':' results'):'No matches. Clear a filter or try fewer words.';
 }
 function readLink(){
  const hash=window.location?.hash||'';
  if(!hash.startsWith('#find?'))return false;
  const query=new URLSearchParams(hash.slice(6));
  input.value=query.get('q')||'';
  for(const field of filters){
   const item=query.get(field.dataset.filter);
   field.value=item&&Array.from(field.options).some(o=>o.value===item)?item:'';
  }
  filter();
  return true;
 }
 function reset(){
  input.value='';for(const f of filters)f.value='';
  if(window.location?.hash.startsWith('#find?'))window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
  filter();
 }
 one('[data-clear]',finder).onclick=()=>{reset();input.focus()};
 all('.pulpit-jumps a').forEach(a=>a.addEventListener('click',reset));
 input.oninput=filter;
 for(const f of filters)f.onchange=filter;
 if(!readLink())filter();
 finder.hidden=false;
 window.addEventListener('hashchange',()=>{if(!readLink())reset()});
 for(const anchor of all('.pulpit-choices a')||[])anchor.addEventListener('click',()=>{if(window.location.hash===anchor.hash)readLink()});
 window.addEventListener('pageshow',e=>{if(!e.persisted&&!readLink())filter()});
}
