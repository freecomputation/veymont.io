(function(){
 'use strict';
 const el=id=>document.getElementById('hi-'+id);
 const init=()=>{
  const root=document.getElementById('institute');
  if(!root)return;
  const key='veymont-institute';
  let previous,book={notes:{},title:'',body:''},problem=false;
  const status=msg=>{for(const id of ['status','paper-status'])if(el(id))el(id).textContent=msg};
  try{
   previous=localStorage.getItem(key);
   if(previous!==null){
    const saved=JSON.parse(previous);
    if(!window.validInstitute(saved))throw Error('Incomplete data');
    book=saved;
   }
  }catch{problem=true;status('Saved work cannot be read. Copy any new writing before leaving this page.')}
  function updateCount(){
   const count=Object.keys(book.notes).length;
   for(const span of root.querySelectorAll('[data-saved-count]'))span.textContent=count?' ('+count+')':'';
  }
  updateCount();
  function persist(message){
   try{
    if(problem||!window.validInstitute(book))throw Error('Invalid');
    if(localStorage.getItem(key)!==previous){
     status('Your research changed in another tab. Copy these edits before reloading. This version was not saved.');
     return false;
    }
    const value=JSON.stringify(book);
    localStorage.setItem(key,value);
    previous=value;updateCount();status(message||'Saved in this browser.');return true;
   }catch{status('Could not save. Copy your writing or download the paper before leaving this page.');return false}
  }
  window.addEventListener('pageshow',e=>{if(e.persisted&&!problem&&localStorage.getItem(key)!==previous)location.reload()});
  const catalog=el('catalog');
  if(catalog){
   const strip=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   const list=[...catalog.children].map(row=>({row,title:row.querySelector('strong').textContent,search:strip(row.textContent+' '+row.dataset.search)}));
   const query=el('search'),era=el('era'),order=el('order');
   function filter(){
    const terms=strip(query.value).trim().split(/\s+/);
    let n=0;
    for(const {row,search} of list){
     row.hidden=!!(era.value&&era.value!==row.dataset.era)||!terms.every(t=>search.includes(t));
     if(!row.hidden)n++;
    }
    el('total').textContent=n?n+(n===1?' study':' studies'):'No matches. Try another period or reset the search.';
   }
   function sort(){
    const results=list.slice();
    if(order.value==='title')results.sort((a,b)=>a.title.localeCompare(b.title,'en'));
    if(order.value==='late')results.reverse();
    for(const {row} of results)catalog.append(row);
    filter();
   }
   el('reset').onclick=()=>{query.value='';era.value='';order.value='early';sort();query.focus()};
   query.oninput=filter;era.onchange=filter;order.onchange=sort;
   root.querySelector('.hi-find').hidden=false;sort();
   window.addEventListener('pageshow',sort);
  }
  const map=root.querySelector('[data-map-record]');
  if(map&&window.VeymontAtlas){
   const study=JSON.parse(map.dataset.mapRecord);
   map.innerHTML=window.VeymontAtlas.render(study);
   window.VeymontAtlas.bind(map,study);
  }
  const zoom=el('zoom');
  if(zoom&&zoom.showModal){
   const img=zoom.querySelector('img'),box=el('canvas');
   let level=0;
   function scale(v){
    level=Math.min(4,Math.max(0,v));img.className='hi-scale-'+level;
    el('less').disabled=level===0;el('more').disabled=level===4;
    if(!level){box.scrollLeft=0;box.scrollTop=0}
   }
   for(const a of root.querySelectorAll('.hi-image'))a.onclick=e=>{e.preventDefault();scale(0);zoom.showModal()};
   el('less').onclick=()=>scale(level-1);el('fit').onclick=()=>scale(0);el('more').onclick=()=>scale(level+1);
   el('close').onclick=()=>zoom.close();
  }
  function node(tag,text,cls){
   const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x;
  }
  function link(path,text){const a=node('a',text);a.href=path;return a}
  function button(text,fn){const b=node('button',text);b.type='button';b.onclick=fn;return b}
  async function copy(text,b){
   try{await navigator.clipboard.writeText(text);b.textContent='Citation copied';setTimeout(()=>{b.textContent='Copy citation'},2200)}
   catch{const field=node('textarea','');field.value=text;field.readOnly=true;field.setAttribute('aria-label','Copy this citation');b.after(field);field.focus();field.select();field.onblur=()=>field.remove()}
  }
  for(const b of root.querySelectorAll('[data-copy]'))b.onclick=()=>copy(b.dataset.copy,b);
  const study=root.querySelector('[data-study]');
  if(study){
   const id=study.dataset.study,note=el('note'),save=el('save');
   const refresh=()=>{save.textContent=Object.hasOwn(book.notes,id)?'Remove from desk':'Save to desk'};
   note.value=book.notes[id]||'';
   note.oninput=()=>{book.notes[id]=note.value;if(persist())refresh()};
   save.onclick=()=>{
    if(Object.hasOwn(book.notes,id)){
     if(note.value&&!confirm('Remove this study and its private annotation? Citations in the paper will remain.'))return;
     const old=note.value;delete book.notes[id];
     if(persist('Removed from your desk.'))note.value='';else book.notes[id]=old;
    }else{
     book.notes[id]=note.value;if(!persist('Saved to your research desk.'))delete book.notes[id];
    }
    refresh();
   };
   refresh();
   for(const x of root.querySelectorAll('.hi-note,.hi-live'))x.hidden=false;
  }
  const desk=el('desk');if(!desk)return;
  const studies=JSON.parse(desk.dataset.studies),items=new Map(studies.map(x=>[x.id,x]));
  const fields=[el('select-0'),el('select-1')],title=el('title'),body=el('body');
  const saved=()=>Object.keys(book.notes).filter(k=>items.has(k));
  function shelf(){
   const list=el('saved');list.replaceChildren();
   if(!saved().length)list.append(node('p','Choose a study below or save one from its page.','small'));
   for(const id of saved()){
    const r=items.get(id),row=node('div','','hi-shelf-item');
    row.append(link(r.urlPath,r.title),button('Compare',()=>{const i=fields[0].value===id?0:1;fields[i].value=id;show(i);fields[i].focus()}));
    if(book.notes[id]){
     const details=node('details','');details.append(node('summary','My annotation'),node('p',book.notes[id]));row.append(details);
    }
    list.append(row);
   }
  }
  function reader(){
   const refs=[];
   const text=body.value.replace(/\[([a-z0-9-]+)\]/g,(marker,id)=>{
    if(!items.has(id))return marker;
    if(!refs.includes(id))refs.push(id);
    return '['+(refs.indexOf(id)+1)+']';
   });
   return {text,entries:refs.map((id,i)=>'['+(i+1)+'] '+items.get(id).citation)};
  }
  function paper(){
   const {text,entries}=reader();
   return [title.value.trim()||'Untitled research paper',text.trim(),...(entries.length?['Sources',...entries]:[])].join('\n\n');
  }
  function preview(){
   const {text,entries}=reader();
   const words=(body.value.trim().match(/\S+/g)||[]).length;
   el('count').textContent=words+(words===1?' word':' words')+' · '+entries.length+' sources';
   const refs=el('references');refs.replaceChildren();
   if(entries.length)refs.append(node('h3','Sources'),...entries.map(t=>node('p',t,'small')));
   const printable=el('print-copy');
   printable.replaceChildren(node('h1',title.value.trim()||'Untitled research paper'),node('p',text.trim()),refs.cloneNode(true));
   printable.lastChild.removeAttribute('id');
  }
  function edit(){book.title=title.value;book.body=body.value;preview();persist()}
  function cite(r){
   const text=' ['+r.id+']';
   if(body.value.length+text.length>body.maxLength){status('The paper is full. Make room for a citation.');return}
   body.setRangeText(text,body.selectionEnd,body.selectionEnd,'end');edit();body.focus();
  }
  function show(i){
   const pick=fields[i],other=fields[1-i];
   if(pick.value===other.value)other.value=studies.find(s=>s.id!==pick.value).id;
   for(const field of fields){
    const r=items.get(field.value),box=field.closest('section').querySelector('.hi-preview');
    box.replaceChildren(node('h3',r.title),node('p',r.date+' · '+r.place,'small'));
    if(r.image){const img=document.createElement('img');img.src='/institute-plates/'+r.image;img.alt=r.alt;box.append(img)}
    if(r.quote)box.append(node('blockquote',r.quote));
    box.append(node('p',r.summary));
    const more=node('details','');
    more.append(node('summary','Read the study'),...r.body.map(p=>node('p',p)),node('p',r.question),link(r.href,r.passage+' · KJV'));
    box.append(more,node('p',r.source,'small'),link(r.urlPath,'Open study and annotate'));
    if(book.notes[r.id])box.append(node('p',book.notes[r.id],'hi-private'));
    const actions=node('div','','hi-actions');
    actions.append(button('Cite in paper',()=>cite(r)),button('Copy citation',e=>copy(r.citation,e.currentTarget)));
    if(!Object.hasOwn(book.notes,r.id))actions.append(button('Save to desk',()=>{book.notes[r.id]='';if(persist('Study saved.')){shelf();show(i)}else delete book.notes[r.id]}));
    box.append(actions);
   }
  }
  title.value=book.title;body.value=book.body;
  title.oninput=body.oninput=edit;
  const defaults=[...new Set([...saved(),...studies.filter(r=>r.year===1611||r.year===1526).map(r=>r.id),...items.keys()])];
  fields.forEach((s,i)=>{s.value=defaults[i];s.onchange=()=>show(i)});
  shelf();show(0);preview();desk.hidden=false;
  const toggle=button('Preview paper',()=>{
   const copy=el('print-copy');
   copy.classList.toggle('hi-visible');
   toggle.textContent=copy.classList.contains('hi-visible')?'Close preview':'Preview paper';
   if(copy.classList.contains('hi-visible'))copy.scrollIntoView({block:'start'});
  });
  el('print').before(toggle);
  el('print').onclick=()=>window.print();
  el('download').onclick=()=>{
   const blob=new Blob([paper()+'\n'],{type:'text/plain;charset=utf-8'});
   const name='Veymont-Research-Paper.txt';
   if(window.offerLocalFile){window.offerLocalFile(el('download'),blob,name,'research paper');return}
   const a=link(URL.createObjectURL(blob),name);a.download=name;desk.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  el('write').onclick=()=>{
   if(!body.value.trim()){status('Write an argument before copying this paper.');return}
   try{
    const existing=localStorage.getItem('veymont-writing'),rows=existing===null?[]:JSON.parse(existing);
    const doc={id:'history-'+crypto.randomUUID(),title:title.value.trim()||'Untitled research paper',author:'',passage:'',notes:'',body:paper().split('\n\n').slice(1).join('\n\n'),updated:Date.now()};
    if(!window.validWriting(rows)||!window.validWriting([doc,...rows])||existing!==localStorage.getItem('veymont-writing'))throw Error('Check desk');
    localStorage.setItem('veymont-writing',JSON.stringify([doc,...rows]));
    const target=link('/writing','Open writing desk');desk.append(target);target.click();
   }catch{status('No copy was added. Check available storage and the 100-document limit. You can still download the paper here.')}
  };
 };
 if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',init);else init();
})();
