/* The manuscript and any selected verse numbers stay in this browser. */
(function(){
 'use strict';
 const key='veymont-writing';
 const fields=['title','author','passage','body','notes'];
 const caps=[200,200,200,150000,30000];
 function valid(rows){
  const ids=new Set();
  return Array.isArray(rows)&&rows.length<=100&&rows.every(r=>{
   if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==7||
    typeof r.id!=='string'||!/^[a-z0-9-]{8,64}$/.test(r.id)||ids.has(r.id)||
    !Number.isSafeInteger(r.updated)||r.updated<1)return false;
   ids.add(r.id);
   return fields.every((k,i)=>typeof r[k]==='string'&&r[k].length<=caps[i]&&
    !r[k].includes('\0')&&(i>=3||!/[\n\r]/.test(r[k])));
  });
 }
 if(!window.validWriting)window.validWriting=valid;
 const get=id=>document.getElementById('wd-'+id);
 const root=document.getElementById('writing-desk');
 if(!root)return;
 const canon=JSON.parse(root.dataset.canon);
 const edit=get('body'),open=get('open'),paper=get('paper'),status=get('status');
 const templates={
  blank:['',''],
  sermon:['New sermon','## Opening\n\n\n## The passage in context\n\n\n## The heart of the message\n\n\n## An illustration\n\n\n## Our response\n\n\n## Closing prayer\n\n'],
  lesson:['Bible lesson','## Opening question\n\n\n## Read together\n\n\n## What do we notice?\n\n\n## Discuss\n\n1. \n2. \n3. \n\n## For the coming week\n\n'],
  devotion:['Daily devotion','## Scripture\n\n\n## Reflection\n\n\n## A practice for today\n\n\n## Prayer\n\n'],
  letter:['Pastoral letter','Dear ,\n\n\n\nYours in Christ,\n']
 };
 let state=null,mode='edit',dirty=false,timer,undo=[],redo=[],previous,typed=0,citation='',scripture='',request=0,fileUrl='';
 function notice(text=''){
  get('warning').hidden=!text;
  get('warning').textContent=text;
 }
 function recover(message){
  notice(message);
  status.textContent='Changes are unsaved.';
  get('conflict').hidden=false;
 }
 function load(keyName=key){
  const raw=localStorage.getItem(keyName);
  const rows=raw===null?[]:JSON.parse(raw);
  if(keyName===key&&!valid(rows))throw Error();
  return rows;
 }
 function values(){
  const doc={...state};
  for(const k of fields)doc[k]=get(k).value;
  return doc;
 }
 function fresh(){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
  return {id,updated:Date.now(),title:'',author:'',passage:'',body:'',notes:''};
 }
 function option(target,value,label){
  const node=document.createElement('option');node.value=value;node.textContent=label;target.append(node);
 }
 function label(d){return d.title.trim()||'Untitled manuscript'}
 function menu(rows){
  open.replaceChildren();
  const saved=rows.some(r=>r.id===state.id);
  if(!saved)option(open,state.id,'New manuscript');
  for(const r of rows)option(open,r.id,label(r)+' · '+new Date(r.updated).toLocaleString());
  open.value=state.id;
  get('delete').disabled=!saved;
 }
 function privateCopy(){return mode==='pulpit'}
 function cleanDownload(){
  if(fileUrl){URL.revokeObjectURL(fileUrl);fileUrl=''}
  get('ready').hidden=true;
  get('link').removeAttribute('href');
 }
 function selectMode(name){
  mode=name;
  cleanDownload();
  const writing=name==='edit';
  for(const x of ['edit','reader','pulpit'])get(x).setAttribute('aria-pressed',String(name===x));
  get('page').hidden=!writing;
  paper.hidden=writing;
  get('copy-help').hidden=writing;
  const message=privateCopy()?'Pulpit copy uses larger type and includes delivery notes.':'Reader copy omits delivery notes.';
  get('copy-help').textContent=message;
  get('explain').textContent=message;
  if(!writing)render();
 }
 function display(doc,rows){
  clearTimeout(timer);dirty=false;state=doc;
  for(const k of fields)get(k).value=doc[k];
  undo=[];redo=[];typed=0;previous=snapshot();
  notice();
  get('conflict').hidden=true;
  get('start').hidden=rows.length>0||!!doc.body;
  get('private').open=false;
  get('ref').value=doc.passage;
  clearPassage();
  for(const n of ['more','books','bible','export'])toggle(n,false);
  menu(rows);selectMode('edit');counts();
  status.textContent=rows.some(r=>r.id===doc.id)?'Saved on this device · '+new Date(doc.updated).toLocaleString():'Autosave begins when you write.';
 }
 function commit(doc,copy=false,remove=false){
  clearTimeout(timer);
  let rows;
  try{rows=load()}catch{
   recover('Cannot read saved documents here. They are untouched. Download a private backup to keep your work.');return false;
  }
  const index=rows.findIndex(r=>r.id===doc.id);
  if(!copy&&JSON.stringify(rows[index]||null)!==JSON.stringify(open.dataset.saved==='yes'?state:null)){
   recover('The saved version changed in another tab. Keep both by saving a copy, or reopen the latest version.');return false;
  }
  if(copy&&index>=0){notice('Please try creating the copy again.');return false}
  if(index>=0)rows.splice(index,1);
  if(!remove)rows.unshift(doc);
  if(!valid(rows)){
   recover(rows.length>100?'This browser holds 100 documents. Download a backup before making room.':'Check the document fields and their length. Your last saved copy is unchanged.');return false;
  }
  try{localStorage.setItem(key,JSON.stringify(rows))}catch{
   recover('This browser could not save your changes. Storage may be full or blocked. Download a private backup before leaving.');return false;
  }
  if(remove||copy){
   show(remove?(rows[0]||fresh()):doc,rows);
  }else{
   state=doc;dirty=false;open.dataset.saved='yes';menu(rows);
   get('conflict').hidden=true;notice();
   status.textContent='Saved on this device · '+new Date(doc.updated).toLocaleTimeString();
  }
  return true;
 }
 function show(doc,rows){
  open.dataset.saved=rows.some(r=>r.id===doc.id)?'yes':'no';
  display(doc,rows);
 }
 function save(force=false){
  if(!dirty&&!force)return true;
  const doc=values();
  doc.updated=Date.now();
  return commit(doc);
 }
 function copy(doc){
  return commit({...doc,id:fresh().id,updated:Date.now()},true);
 }
 function changed(){
  dirty=true;cleanDownload();get('start').hidden=true;
  status.textContent='Saving…';counts();
  clearTimeout(timer);timer=setTimeout(()=>save(),350);
 }
 function reopen(){
  try{
   const rows=load();
   if(!window.confirm('Reopen the saved document? Any unsaved changes on this page will be lost.'))return;
   show(rows.find(r=>r.id===state.id)||rows[0]||fresh(),rows);
  }catch{notice('Your documents could not be reopened. Download a private backup before leaving.')}
 }
 open.onchange=()=>{
  const id=open.value;
  open.value=state.id;
  if(!save())return;
  try{
   const rows=load(),doc=rows.find(r=>r.id===id);
   if(!doc){menu(rows);notice('This document has been removed in another tab.');return}
   show(doc,rows);
  }catch{notice('Unable to read this document. Your current work is still on the page.')}
 };
 get('new').onclick=()=>{get('start').hidden=false;get('blank').focus()};
 get('rename').onclick=()=>{selectMode('edit');toggle('more',false);get('title').focus();get('title').select()};
 root.onkeydown=e=>{
  if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='s'){
   e.preventDefault();save(true);
  }
 };
 for(const [id,[title,body]] of Object.entries(templates)){
  get(id).onclick=()=>{
   if(!save())return;
   const next={...fresh(),title,body};
   if(!commit(next,true))return;
   get('start').hidden=true;get('title').focus();get('title').select();
  };
 }
 get('save').onclick=()=>save(true);
 get('copy').onclick=()=>{if(save()){const doc=values();copy({...doc,title:('Copy of '+label(doc)).slice(0,200)})}};
 get('fork').onclick=()=>copy(values());
 get('reload').onclick=reopen;
 get('delete').onclick=()=>{
  if(save()&&window.confirm('Delete “'+label(state)+'” from this browser? This cannot be undone.'))commit(state,false,true);
 };
 window.addEventListener('storage',event=>{
  if(event.key!==key&&event.key!==null)return;
  try{
   const rows=load(),match=rows.find(r=>r.id===state.id);
   if(open.dataset.saved==='yes'&&JSON.stringify(match)!==JSON.stringify(state)){
    clearTimeout(timer);get('conflict').hidden=false;
    notice('This document changed elsewhere. Reopen the saved version or keep this page as a separate copy.');
   }
   menu(rows);
  }catch{notice('Your saved documents could not be read. Keep a backup of this page.')}
 });
 window.addEventListener('pagehide',()=>save());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 window.addEventListener('beforeunload',event=>{if(!save()){event.preventDefault();event.returnValue=''}});
 function snapshot(){return [edit.value,edit.selectionStart,edit.selectionEnd]}
 function counts(){
  const n=(edit.value.replace(/^(?:#{1,3}|>|-|\d+\.) /gm,'').match(/\S+/g)||[]).length;
  get('count').textContent=n.toLocaleString()+(n===1?' word':' words')+' · '+(n&&n<130?'under 1':Math.ceil(n/130))+' min at 130 words per minute';
  get('undo').disabled=!undo.length;get('redo').disabled=!redo.length;
 }
 function remember(old){
  undo.push(old);if(undo.length>40)undo.shift();redo=[];
 }
 function revise(snap){
  typed=0;edit.value=snap[0];edit.focus();edit.setSelectionRange(snap[1],snap[2]);
  previous=snapshot();changed();
 }
 function historyMove(back){
  const from=back?undo:redo,to=back?redo:undo;
  if(from.length){to.push(snapshot());revise(from.pop())}
 }
 get('undo').onclick=()=>historyMove(true);
 get('redo').onclick=()=>historyMove(false);
 function insert(text,start=edit.selectionStart,end=edit.selectionEnd,select=0,length=0){
  const full=edit.value.slice(0,start)+text+edit.value.slice(end);
  if(full.length>caps[3]){notice('This addition would exceed the manuscript limit of 150,000 characters.');return false}
  remember(snapshot());
  const cursor=start+(select||text.length);
  revise([full,cursor,cursor+length]);return true;
 }
 function style(token){
  const a=edit.selectionStart,b=edit.selectionEnd,s=edit.value;
  const highlighted=s.slice(a,b)||'text';
  if(a>=token.length&&s.slice(a-token.length,a)===token&&s.slice(b,b+token.length)===token&&a!==b){
   insert(highlighted,a-token.length,b+token.length);
  }else insert(token+highlighted+token,a,b,token.length,highlighted.length);
 }
 const prefix=/^(?:#{1,3}|>|-|\d+\.) /;
 function block(token){
  const s=edit.value,a=s.slice(0,edit.selectionStart).lastIndexOf('\n')+1;
  const selectionEnd=edit.selectionEnd-(edit.selectionEnd>edit.selectionStart&&s[edit.selectionEnd-1]==='\n'?1:0);
  const end=s.indexOf('\n',selectionEnd),b=end<0?s.length:end;
  const lines=s.slice(a,b).split('\n'),number=token==='1. ';
  const clear=lines.every(line=>number?/^\d+\. /.test(line):line.startsWith(token));
  insert(lines.map((line,i)=>(clear?'':number?(i+1)+'. ':token)+line.replace(prefix,'')).join('\n'),a,b);
 }
 get('bold').onclick=()=>style('**');get('italic').onclick=()=>style('*');
 for(const [id,mark] of Object.entries({heading:'## ',quote:'> ',list:'- ',number:'1. '}))get(id).onclick=()=>block(mark);
 edit.onkeydown=e=>{
  if(e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey)return;
  const k=e.key.toLowerCase();
  if(['b','i','z','y'].includes(k)){
   e.preventDefault();
   if(k==='b'||k==='i')style(k==='b'?'**':'*');else historyMove(k==='z'&&!e.shiftKey);
  }
 };
 edit.onbeforeinput=e=>{
  if(e.cancelable&&/^history(?:Undo|Redo)$/.test(e.inputType)){
   e.preventDefault();historyMove(e.inputType==='historyUndo');return;
  }
  previous=snapshot();
 };
 for(const k of fields)get(k).oninput=e=>{
  if(k==='body'){
   if(Date.now()-typed>750||e.inputType!=='insertText'||redo.length)remember(previous);
   typed=Date.now();previous=snapshot();
  }
  changed();
 };
 function toggle(id,force){
  const btn=get(id),panel=document.getElementById(btn.getAttribute('aria-controls'));
  const expanded=force===undefined?panel.hidden:force;
  panel.hidden=!expanded;btn.setAttribute('aria-expanded',String(expanded));
  if(expanded&&id==='bible'){
   toggle('books',false);
   if(!get('ref').value)get('ref').value=get('passage').value;
   get('ref').focus();
  }
  if(expanded&&id==='books'){toggle('bible',false);shelf()}
 }
 for(const id of ['bible','books','more','export','help'])get(id).onclick=()=>toggle(id);
 function clearPassage(){
  request++;get('reading').textContent='';get('add').hidden=true;scripture='';
 }
 get('ref').oninput=clearPassage;
 get('ref').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();get('find').click()}};
 get('find').onclick=async()=>{
  clearPassage();
  const ticket=request;
  const lines=get('reading');
  const input=get('ref').value.trim().replace(/\s+/g,' ');
  const m=/^((?:[1-3] )?[a-z ]+) ([1-9]\d{0,2})(?:\s*:\s*([1-9]\d{0,2})(?:\s*[-–—]\s*([1-9]\d{0,2}))?)?$/i.exec(input);
  const book=m&&canon.find(b=>b[1].toLowerCase()===m[1].toLowerCase().replace(/^psalm$/,'psalms'));
  if(!book||+m[2]>book[2]||(m[4]&&+m[4]<+m[3])){
   lines.textContent='Check the book, chapter and verses. Try John 3:16–18.';return;
  }
  lines.textContent='Opening the passage…';
  try{
   const response=await fetch('/sermons/text/'+book[0]+'/'+m[2],{cache:'no-store',credentials:'same-origin'});
   if(request!==ticket)return;
   if(response.status===451){lines.textContent='Use your own King James Bible for this passage. The text archive is unavailable in your region.';return}
   if(!response.ok)throw Error();
   const {chapter}=await response.json();
   if(ticket!==request)return;
   const first=+m[3]||1,last=+m[4]||+m[3]||chapter.length;
   if(last>chapter.length){lines.textContent='This chapter has '+chapter.length+' verses. Check the reference.';return}
   const ref=(book[0]==='psalms'?'Psalm':book[1])+' '+m[2]+(m[3]?':'+first+(first===last?'':'–'+last):'');
   scripture=chapter.slice(first-1,last).map(([verse],i)=>'> '+(first+i)+' '+verse).join('\n')+'\n\n'+ref+' (KJV)';
   lines.textContent=scripture.replace(/^> /gm,'');get('add').hidden=false;
  }catch{if(ticket===request)lines.textContent='The chapter could not be opened. Check your connection and try again.'}
 };
 function shelf(){
  citation='';
  const select=get('sources'),cite=get('cite'),out=get('citation');
  select.replaceChildren();cite.hidden=true;select.disabled=true;
  try{
   const list=load('veymont-shelves');
   const books=JSON.parse(document.getElementById('writing-sources')?.textContent||'{}');
   if(!Array.isArray(list)||list.length>5000||(window.validShelves&&!window.validShelves(list)))throw Error();
   function resolve(r){
    if(!r||typeof r.id!=='string'||!['locator','shelf','quote'].every(k=>typeof r[k]==='string'))return null;
    const local=r.id.match(/^(pg-[1-9]\d{0,6})(?:-(p-\d{5,6}))?$/);
    const external=/^ext-[1-9]\d{0,6}$/.test(r.id);
    if(!local&&!external)return null;
    const info=books[r.id]||(local&&books[local[1]])||(external&&books[r.id.replace(/^ext-/,'pg-')]);
    if(!Array.isArray(info))return external?['External source '+r.id,'','','']:null;
    const [title,author,href,edition]=info;
    if(local){
     const paragraph=/^p-\d{5,6}$/.test(r.locator.trim())?r.locator.trim():local[2];
     if(paragraph)return [title,author,'/bibliography/read/'+local[1]+'?paragraph='+paragraph+'#'+paragraph,edition];
    }
    return [title,author,href,edition];
   }
   const rows=list.map(r=>[r,resolve(r)]).filter(pair=>pair[1]);
   if(!rows.length){out.textContent='Save a book or quotation to a shelf in the library first.';return}
   for(const [idx,[r,info]] of rows.entries())option(select,String(idx),[r.shelf,info[0],r.locator||r.id.split('-p-')[1]].filter(Boolean).join(' · '));
   select.disabled=false;
   select.onchange=()=>{
    const [r,[title,author,url,edition]]=rows[+select.value];
    const quote=r.quote.trim().split(/\r?\n/).map(line=>'> '+line).join('\n');
    const ref=[author,title,edition,r.locator,url?.startsWith('/')?location.origin+url:url].filter(Boolean).join(' · ');
    citation=(r.quote.trim()?quote+'\n\n':'')+ref;
    out.textContent=citation.replace(/^> /gm,'');cite.hidden=false;
   };
   select.value='0';select.onchange();
  }catch{out.textContent='Could not open these shelves. The saved entries have been left untouched.'}
 }
 function addSource(text,id){
  if(!text)return;
  const at=edit.selectionStart;
  const start=edit.value.slice(0,at);
  if(insert((start&&!start.endsWith('\n\n')?'\n\n':'')+text+'\n\n',at,at))toggle(id,false);
 }
 get('add').onclick=()=>addSource(scripture,'bible');
 get('cite').onclick=()=>addSource(citation,'books');
 // The small markup language never evaluates HTML, links, images or scripts.
 function make(tag,txt,cls){
  const el=document.createElement(tag);
  if(txt!==undefined)el.textContent=txt;
  if(cls)el.className=cls;
  return el;
 }
 function format(el,text){
  let offset=0;
  for(const m of text.matchAll(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g)){
   el.append(text.slice(offset,m.index),make(m[1]?'strong':'em',m[1]||m[2]));
   offset=m.index+m[0].length;
  }
  el.append(text.slice(offset));
 }
 function render(){
  const d=values();
  paper.replaceChildren();
  paper.className=privateCopy()?'wd-large':'';
  if(d.title.trim())paper.append(make('h2',d.title));
  const by=[d.author,d.passage].filter(s=>s.trim()).join(' · ');
  if(by)paper.append(make('p',by,'wd-sign'));
  let last,group;
  for(const line of d.body.split(/\r?\n/)){
   if(!line.trim()){last='';continue}
   const mark=line.match(prefix)?.[0]||'';
   const name=mark.startsWith('#')?'h3':mark==='- '?'ul':mark==='> '?'blockquote':mark?'ol':'p';
   if(name!==last||name==='h3'){
    group=make(name);paper.append(group);
   }else if(name==='p'||name==='blockquote')group.append('\n');
   const text=line.slice(mark.length);
   if(name==='ol'||name==='ul'){
    const item=make('li');if(name==='ol')item.value=parseInt(mark,10);
    format(item,text);group.append(item);
   }else if(name==='blockquote')group.append(text);
   else format(group,text);
   last=name;
  }
  if(privateCopy()&&d.notes.trim())paper.append(make('h3','Delivery notes'),make('p',d.notes));
 }
 for(const x of ['edit','reader','pulpit'])get(x).onclick=()=>selectMode(x);
 get('print').onclick=()=>{render();window.print()};
 window.addEventListener('beforeprint',render);
 function textCopy(d,md){
  let body=d.body;
  if(!md)body=body.split('\n').map(line=>line.startsWith('> ')?line.slice(2):line.replace(/^#{1,3} /,'').replace(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g,(_,a,b)=>a||b)).join('\n');
  return [d.title&&(md?'# ':'')+d.title,d.author,d.passage,body,
   privateCopy()&&d.notes.trim()?(md?'## ':'')+'Delivery notes\n\n'+d.notes:''].filter(Boolean).join('\n\n')+'\n';
 }
 // RTF carries editable type and spacing without embedding HTML or objects.
 function richText(d){
  function escape(s){
   return s.replace(/[\\{}\x00-\x1f\x7f-\uffff]/g,c=>{
    if(c==='\\'||c==='{'||c==='}')return '\\'+c;
    if(c==='\n')return '\\line ';
    if(c==='\t')return '\\tab ';
    const unit=c.charCodeAt(0);
    return '\\u'+(unit>32767?unit-65536:unit)+'?';
   });
  }
  const size=privateCopy()?32:24;
  let rtf='{\\rtf1\\ansi\\deff0\\uc1{\\fonttbl{\\f0\\froman Times New Roman;}}\\f0 ';
  function line(text,style='',decorated=false){
   let content=escape(text);
   if(decorated)content=content.replace(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g,(_,b,i)=>b?'{\\b '+b+'}':'{\\i '+i+'}');
   rtf+='{\\pard\\sa100\\fs'+size+style+' '+content+'\\par}\n';
  }
  if(d.title)line(d.title,'\\keepn\\b\\fs'+(size+14));
  if(d.author||d.passage)line([d.author,d.passage].filter(Boolean).join(' · '),'\\i\\sa280');
  for(const row of d.body.split(/\r?\n/)){
   if(/^#{1,3} /.test(row))line(row.replace(prefix,''),'\\keepn\\b\\sb180\\fs'+(size+6),true);
   else if(row.startsWith('> '))line(row.slice(2),'\\li480\\ri240');
   else if(row.startsWith('- '))line('•\t'+row.slice(2),'\\li720\\fi-360\\tx720',true);
   else if(/^\d+\. /.test(row))line(row,'\\li720\\fi-360',true);
   else line(row,'',true);
  }
  if(privateCopy()&&d.notes.trim()){line('Delivery notes','\\b\\keepn\\sb240');line(d.notes)}
  return rtf+'}';
 }
 function file(kind){
  const doc=values();
  let type,text;
  if(kind==='json'){
   type='application/json';text=JSON.stringify({format:'veymont-writing-v1',document:doc},null,2);
   toggle('export',true);
  }else if(kind==='rtf'){
   type='application/rtf';text=richText(doc);
  }else if(kind==='html'){
   render();
   type='text/html';
   text='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Veymont manuscript</title><style>body{margin:6% auto;padding:0 5%;max-width:42rem;font:1.18rem/1.65 Georgia,serif;color:#33241a;overflow-wrap:anywhere}.wd-large{font-size:1.45rem}p,li,blockquote{white-space:pre-wrap}blockquote{padding-left:1em;margin-left:0;border-left:2px solid #ac936a}.wd-sign{font-style:italic}h2,h3{break-after:avoid}@media print{body{margin:0;padding:0;font-size:12pt}.wd-large{font-size:16pt}}</style><body><article class="'+paper.className+'">'+paper.innerHTML+'</article></body></html>';
  }else{
   type=kind==='md'?'text/markdown':'text/plain';
   text=textCopy(doc,kind==='md');
  }
  cleanDownload();
  const link=get('link');
  const name=label(doc).replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,65).replace(/^-|-$/g,'')||'Manuscript';
  link.download=name+'-'+(kind==='json'?'private':mode==='pulpit'?'pulpit':'reader')+'.'+kind;
  fileUrl=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));
  link.href=fileUrl;
  link.textContent='Save '+link.download;
  get('ready').hidden=false;
  link.click();
 }
 for(const type of ['json','md','html','txt','rtf'])get(type).onclick=()=>file(type);
 get('backup').onclick=()=>file('json');
 get('import').onclick=()=>get('file').click();
 get('file').onchange=async()=>{
  const input=get('file'),chosen=input.files[0];input.value='';
  if(!chosen)return;
  try{
   if(chosen.size>1200000)throw Error();
   const data=JSON.parse(await chosen.text());
   if(data?.format!=='veymont-writing-v1'||!valid([data.document]))throw Error();
   if(save())copy(data.document);
  }catch{notice('Choose a valid Veymont writing desk JSON backup. Your existing documents remain unchanged.')}
 };
 get('controls').hidden=false;
 try{
  const rows=load();show(rows[0]||fresh(),rows);
 }catch{
  show(fresh(),[]);
  notice('Saved documents are unavailable. You can still write and download a private backup on this page.');
 }
})();
