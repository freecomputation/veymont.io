/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
 'use strict';
 function by(id){return document.getElementById(id)}

 function openSet(){
  var target=by(window.location.hash.slice(1));
  if(!target||!target.classList.contains('book-set'))return;
  target.open=true;
  target.scrollIntoView({block:'start'});
 }
 if(window.location&&by('collections')){openSet();window.addEventListener('hashchange',openSet)}
 function reader(root){
  var form=by('reader-save'),quote=by('reader-quote'),shelf=by('reader-shelf'),info=by('reader-status'),alert=by('reader-warning');
  var key='veymont-shelves',current,baseline,rows,p,trigger;
  function close(){form.hidden=true;quote.value='';current=null;if(trigger)trigger.focus()}
  function edit(triggerButton){
   var id=triggerButton.dataset.quote,article=by(id),para=article.querySelector('.ed-prose');
   if(!form.hidden&&p!==id){alert.textContent='Save or cancel the current quotation first.';form.scrollIntoView({block:'center'});return}
   if(!form.hidden)return;
   var selection=window.getSelection(),raw=para.textContent,words='';
   if(selection&&selection.rangeCount&&para.contains(selection.anchorNode)&&para.contains(selection.focusNode))words=selection.getRangeAt(0).toString().trim();
   try{
    baseline=localStorage.getItem(key);rows=baseline===null?[]:JSON.parse(baseline);
    if(!window.validShelves(rows))throw Error();
   }catch(e){info.textContent='Shelves unavailable. You can still read the text and copy words manually.';article.after(info);return}
   trigger=triggerButton;p=id;current=raw;
   var names=by('reader-shelves');names.textContent='';
   new Set(rows.map(function(r){return r.shelf})).forEach(function(v){option(names,v,v)});
   by('reader-label').textContent='Save paragraph '+p;
   info.textContent='';alert.textContent='';
   if(words&&raw.indexOf(words)>=0&&words.length<=1000)quote.value=words;
   else if(raw.length<=1000)quote.value=raw;
   else {quote.value='';alert.textContent='Copy up to 1,000 characters from this paragraph and paste them here.'}
   article.after(form);form.hidden=false;shelf.focus()
  }
  form.onsubmit=function(e){
   e.preventDefault();
   var name=shelf.value.trim(),text=quote.value.trim();
   if(!current||!text||text.length>1000||current.indexOf(text)<0){alert.textContent='Use the exact words in this paragraph, up to 1,000 characters.';return}
   if(!name||name.length>80){alert.textContent='Enter a shelf name of 1 to 80 characters.';return}
   var next=rows.concat({id:root.dataset.book+'-'+p,shelf:name,quote:text,locator:p});
   if(!window.validShelves(next)){alert.textContent='This paragraph may already be on that shelf. Try another shelf or check your saved items.';return}
   try{
    if(localStorage.getItem(key)!==baseline){alert.textContent='Shelves changed. Copy the quotation and reopen this form.';return}
    localStorage.setItem(key,JSON.stringify(next))
   }catch(err){alert.textContent='Storage unavailable. Copy this quotation before leaving.';return}
   close();by(p).after(info);info.textContent='Saved '+p+' to '+name+'. ';
   var link=node('a','Open my shelves');link.href='/bibliography#saved';info.appendChild(link);
   info.scrollIntoView({block:'nearest'})
  };
  by('reader-cancel').onclick=close;
  root.querySelectorAll('[data-quote]').forEach(function(b){b.hidden=false;b.onclick=function(){edit(b)}})
 }
 if(by('library-reader')){reader(by('library-reader'));return}

 var root=by('book-finder'),source=by('book-data');
 if(!root||!source)return;
 var data;
 try{data=JSON.parse(source.textContent)}catch(e){return}
 if(!data||!Array.isArray(data.books)||!Array.isArray(data.items))return;

 var query=by('book-query'),category=by('book-category'),order=by('book-sort'),scope=by('book-shelf');
 var count=by('book-count'),results=by('book-results'),status=by('book-status'),notice=by('book-warning');
 var editor=by('shelf-editor'),name=by('shelf-name'),locator=by('shelf-locator'),quote=by('shelf-quote');
 var problem=by('shelf-warning'),include=by('book-quotes'),download=by('book-download');
 var catalog=[],index=Object.create(null),collections=[],editions='Veymont editions',addresses='Sermons and addresses';
 var key='veymont-shelves',page=0,size=12,entries=[],baseline=null,available=false,draft=null;
 var stale='These shelves changed in another tab. Copy any changes, cancel this edit and open the latest version.';
 var unavailable='Your shelves are unavailable in this browser. You can still search the library.';
 var alphabet=new Intl.Collator('en',{sensitivity:'base',numeric:true});
 function node(tag,text,cls){
  var el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(cls)el.className=cls;
  return el
 }
 function option(box,value,label){
  var el=node('option',label);el.value=value;box.appendChild(el)
 }
 function message(target,text){target.textContent=text;target.hidden=!text}
 function words(s){
  return s.toLowerCase().replace(/æ/g,'ae').replace(/œ/g,'oe').normalize('NFKD').replace(/[\u0300-\u036f'’]/g,'').replace(/[\s.,!?;:"“”()[\]{}\/\\_–—-]+/g,' ').trim()
 }
 function register(id,title,author,kind,subjects,host,start,end){
  if(index[id]||typeof title!=='string'||!title.trim())return;
  var book={id:id,title:title,author:author||'',kind:kind,host:host||'',start:start,end:end};
  book.search=words([id,title,author,subjects,host].join(' '));
  index[id]=book;catalog.push(book);
  if(collections.indexOf(kind)<0)collections.push(kind)
 }
 data.books.forEach(function(b){
  if(!Array.isArray(b)||typeof b[0]!=='string'||!/^pg-[1-9]\d{0,6}$/.test(b[0]))return;
  register(b[0],b[1],b[2],editions,b[4])
 });
 var requestKind='Books to request';
 var held=new Set(data.held||[]);
 (data.requests||[]).forEach(function(row){
  var id='pg-'+row[0],owned=held.has(id);
  if(owned)data.editions[id]={issued:row[5]};
  register(id,row[1],row[2],owned?editions:requestKind,row[3]+' '+row[4]);
  index[id].pending=!owned
 });
 data.items.forEach(function(group){
  if(!Array.isArray(group)||!/^pg-[1-9]\d{0,6}$/.test(group[0])||!Array.isArray(group[1]))return;
  var host=index[group[0]];
  if(!host)return;
  group[1].forEach(function(item){
   if(!Array.isArray(item)||!/^p-\d{5,6}$/.test(item[1])||!/^p-\d{5,6}$/.test(item[2])||+item[2].slice(2)<+item[1].slice(2))return;
   register(host.id+'-'+item[1],item[0],host.author,({'pg-53884':'Bible dictionary','pg-70210':'Historical glossary','pg-42657':'Devotional selections','pg-19830':'Stories and illustrations','pg-33024':'Stories and illustrations'})[host.id]||addresses,host.search,host.title,item[1],item[2])
  })
 });
 [editions,addresses].concat(collections.sort(alphabet.compare).filter(function(k){return k!==editions&&k!==addresses})).forEach(function(k){
  if(collections.indexOf(k)>=0)option(category,k,k)
 });
 function url(id,entry){
  var parts=id.split('-p-'),p=entry&&/^p-\d{5,6}$/.test(entry.locator)?entry.locator:parts[1]?'p-'+parts[1]:'';
  return '/bibliography/read/'+parts[0]+(p?'?paragraph='+p+'#'+p:'')
 }
 function credit(book){
  var id=book.id.split('-p-')[0],ed=data.editions&&data.editions[id];
  return [book.author,book.host?'In '+book.host:'',ed?'Project Gutenberg #'+id.slice(3)+' · '+ed.issued:'',book.start&&book.start!==book.end?'Paragraphs '+book.start+'–'+book.end:''].filter(Boolean).join(' · ')
 }
 function sorted(a,b){
  var x=a.book,y=b.book;
  return (order.value==='author'?alphabet.compare(x.author,y.author):0)||
   alphabet.compare(x.title,y.title)||alphabet.compare(x.author,y.author)||alphabet.compare(x.id,y.id)
 }
 function current(){
  return scope.value==='saved'?entries:entries.filter(function(e){return scope.value==='s-'+e.shelf})
 }
 function scopes(){
  var previous=scope.value,names=[],suggest=by('shelf-names');
  entries.forEach(function(e){if(names.indexOf(e.shelf)<0)names.push(e.shelf)});
  scope.textContent='';suggest.textContent='';
  option(scope,'','Whole library');option(scope,'saved','All saved');
  names.sort(alphabet.compare).forEach(function(s){
   option(scope,'s-'+s,'Shelf · '+s);option(suggest,s,s)
  });
  scope.value=previous&&previous!=='saved'&&names.indexOf(previous.slice(2))<0?'saved':previous;
  include.checked=false
 }
 function refresh(){
  entries=[];available=false;
  try{
   var raw=localStorage.getItem(key),rows=raw===null?[]:JSON.parse(raw);
   if(!window.validShelves||!window.validShelves(rows))throw Error();
   entries=rows;baseline=raw;available=true;message(notice,'')
  }catch(e){
   message(notice,typeof raw==='string'?'This browser’s shelf data could not be read. It has been left untouched. You can still search.':unavailable)
  }
  scopes()
 }
 function conflict(){
  refresh();render();
  if(draft){draft.stale=true;message(problem,available?stale:unavailable)}
  else status.textContent='The shelf changed. Check its latest contents before trying again.'
 }
 function commit(rows,expected){
  var target=draft?problem:notice;
  if(!available){message(target,unavailable);return false}
  if(!window.validShelves(rows)){
   message(target,'This change exceeds the shelf limits. Shorten the entry or remove another item before trying again.');return false
  }
  try{
   if(localStorage.getItem(key)!==expected){conflict();return false}
   var raw=JSON.stringify(rows);
   localStorage.setItem(key,raw);baseline=raw;entries=rows
  }catch(e){
   message(target,'This browser could not save the change. Your saved shelves are unchanged. Check available space and try again.');return false
  }
  message(notice,'');scopes();return true
 }
 function endEdit(){
  draft=null;editor.hidden=true;name.value=locator.value=quote.value='';message(problem,'')
 }
 function begin(book,entry,trigger){
  if(draft){
   message(problem,'Save or cancel this edit first. Your writing is still here.');name.focus();return
  }
  if(!available){message(notice,unavailable);return}
  status.textContent='';
  draft={book:book,entry:entry,trigger:trigger,expected:baseline};
  by('shelf-heading').textContent=entry?'Edit shelf entry':'Save to a reading shelf';
  by('shelf-source').textContent=book.title+(book.author?' · '+book.author:'');
  by('shelf-save').textContent=entry?'Save changes':'Save to shelf';
  name.value=entry?entry.shelf:'';
  locator.value=entry?entry.locator:book.start||'';
  quote.value=entry?entry.quote:'';
  editor.hidden=false;name.focus()
 }
 editor.onsubmit=function(ev){
  ev.preventDefault();
  if(!draft)return;
  if(!available||draft.stale||draft.expected!==baseline){message(problem,available?stale:unavailable);return}
  var shelf=name.value.trim(),item={id:draft.book.id,shelf:shelf,quote:quote.value,locator:locator.value.trim()};
  if(!shelf||shelf.length>80){message(problem,'Enter a shelf name of 1 to 80 characters.');name.focus();return}
  if(item.locator.length>160||item.quote.length>1000){
   message(problem,'Use up to 160 characters for the location and 1,000 for the quotation.');return
  }
  if(entries.some(function(e){return e!==draft.entry&&e.shelf===shelf&&e.id===item.id})){
   message(problem,'That title is already on this shelf. Choose another name or edit the saved entry.');name.focus();return
  }
  var next=entries.slice();
  if(draft.entry)next[next.indexOf(draft.entry)]=item;
  else next.push(item);
  var moving=scope.value.slice(0,2)==='s-';
  if(!commit(next,draft.expected))return;
  if(moving)scope.value='s-'+shelf;
  endEdit();render();status.textContent='Saved to '+shelf+'.';
  count.focus()
 };
 by('shelf-cancel').onclick=function(){
  var trigger=draft&&draft.trigger;endEdit();
  if(trigger&&trigger.isConnected)trigger.focus();else count.focus()
 };
 function remove(entry){
  if(draft){message(problem,'Save or cancel this edit before removing a title.');name.focus();return}
  var expected=baseline;
  if(!window.confirm('Remove this entry and its quotation from '+entry.shelf+'?'))return;
  if(commit(entries.filter(function(e){return e!==entry}),expected)){
   render();status.textContent='Entry removed from '+entry.shelf+'.';count.focus()
  }
 }
 function button(parent,label,book,action){
  var el=node('button',label,'text-button');el.type='button';
  el.setAttribute('aria-label',label+' · '+book.title);el.onclick=action;parent.appendChild(el);
  return el
 }
 function row(book,entry,saved){
  var card=node('article',undefined,'book-hit'),title=node('h4'),actions=node('div',undefined,'actions');
  var kind=book.kind;
  card.appendChild(node('p',kind+(entry?' · '+entry.shelf:''),'eyebrow'));
  if(book.missing)title.textContent=book.title;
  else {
   var link=node('a',book.title);link.href=url(book.id,entry);
   var record=node('a',book.pending?'Request this book':'Edition and contents');record.href='/bibliography/edition/'+book.id.split('-p-')[0];actions.appendChild(record);
   title.appendChild(link)
  }
  card.appendChild(title);
  var details=credit(book);
  if(details)card.appendChild(node('p',details,'book-credit small'));
  if(entry){
   if(entry.locator)card.appendChild(node('p',entry.locator,'book-locator small'));
   if(entry.quote)card.appendChild(node('blockquote',entry.quote,'book-quote'));
   button(actions,'Edit',book,function(){begin(book,entry,this)});
   button(actions,'Remove',book,function(){remove(entry)})
  }else if(available&&!book.pending){
   if(saved)button(actions,'View saved',book,function(){
    query.value=category.value='';scope.value='s-'+saved.shelf;include.checked=false;
    var at=shelfRows().sort(sorted).findIndex(function(r){return r.entry===saved});
    page=Math.max(0,Math.floor(at/size));render();count.focus()
   });
   button(actions,saved?'Save to another shelf':'Save to shelf',book,function(){begin(book,null,this)})
  }
  if(actions.firstChild)card.appendChild(actions);
  results.appendChild(card)
 }
 function shelfRows(){
  return current().map(function(e){
   var id=e.id.replace(/^ext-/,'pg-'),book=index[id],parts=id.split('-p-');
   if(!book&&parts[1]&&index[parts[0]])book=Object.assign({},index[parts[0]],{id:id,start:'p-'+parts[1],end:'p-'+parts[1]});
   var earlier=data.legacy&&data.legacy[e.id];
   if(!book&&earlier)book={id:e.id,kind:'Earlier reference · no local edition',title:earlier[0],author:earlier[1],search:words(earlier.join(' ')),missing:true};
   return {entry:e,book:book||{id:e.id,kind:'Unavailable',title:'Source unavailable · '+e.id,
    author:'',search:e.id,missing:true}}
  })
 }
 function render(){
  var terms=words(query.value).split(' ').filter(Boolean),onShelf=!!scope.value;
  var shelf=onShelf?shelfRows():[],saved=Object.create(null);
  entries.forEach(function(e){if(!saved[e.id])saved[e.id]=e});
  var rows=onShelf?shelf:catalog.map(function(book){return {book:book}});
  rows=rows.filter(function(r){
   if(!onShelf&&r.book.pending&&category.value!==requestKind)return false;
   return (!/^pg-\d+(?:-p-\d+)?$/.test(query.value.trim())||r.book.id===query.value.trim())&&(!category.value||r.book.kind===category.value)&&terms.every(function(t){return r.book.search.indexOf(t)>=0})
  }).sort(sorted);
  var total=rows.length,pages=Math.ceil(total/size);
  page=Math.max(0,Math.min(page,pages-1));
  var first=page*size,last=Math.min(first+size,total);
  count.textContent=total===1?'1 result':total?(first+1)+'–'+last+' of '+total.toLocaleString('en')+' results':'No matching titles';
  results.textContent='';
  if(!total){
   results.appendChild(node('p',onShelf&&!shelf.length?'Save a title from the whole library to start a shelf.':'Try fewer words or reset the filters.','small'))
  }
  rows.slice(first,last).forEach(function(r){row(r.book,r.entry,saved[r.book.id])});
  by('book-pages').hidden=pages<2;by('book-prev').disabled=page===0;by('book-next').disabled=page+1>=pages;
  by('book-page').textContent=pages?'Page '+(page+1)+' of '+pages:'';
  by('book-export').hidden=!shelf.length;
  by('book-export-count').textContent='The bibliography includes '+shelf.length+(shelf.length===1?' entry':' entries')+
   (scope.value==='saved'?' across all shelves':' on this shelf')+', even when filtered.'
 }
 function search(){page=0;status.textContent='';render()}
 query.oninput=search;category.onchange=order.onchange=search;
 scope.onchange=function(){include.checked=false;search()};
 by('book-search').onsubmit=function(ev){ev.preventDefault();search();count.focus()};
 by('book-reset').onclick=function(){
  query.value=category.value=scope.value='';order.value='title';include.checked=false;search();query.focus()
 };
 by('book-prev').onclick=function(){page--;render();count.focus()};
 by('book-next').onclick=function(){page++;render();count.focus()};

 function citation(row){
  var book=row.book,e=row.entry,href=book.missing?'':url(book.id,e),parts=[];
  if(scope.value==='saved')parts.push('Shelf · '+e.shelf);
  parts.push(book.title);
  if(credit(book))parts.push(credit(book));
  if(e.locator)parts.push(e.locator);
  if(href)parts.push(href.charAt(0)==='/'?location.origin+href:href);
  if(include.checked&&e.quote)parts.push('Private quotation\n'+e.quote);
  return parts.join('\n')
 }
 download.onclick=function(){
  if(!scope.value||!available)return;
  try{
   if(localStorage.getItem(key)!==baseline){conflict();return}
   var rows=shelfRows().sort(sorted);
   if(!rows.length)return;
   var label=scope.value==='saved'?'All saved':scope.value.slice(2);
   var text='Veymont bibliography · '+label+'\n\n'+rows.map(citation).join('\n\n')+'\n';
   var blob=new Blob([text],{type:'text/plain;charset=utf-8'});
   if(window.offerLocalFile){
    status.textContent='';
    window.offerLocalFile(download,blob,'Veymont-Bibliography.txt',include.checked?'bibliography with private quotations (text)':'bibliography without quotations (text)');
    include.checked=false;
    return
   }
   var href=URL.createObjectURL(blob);
   var a=node('a');a.href=href;a.download='Veymont-Bibliography.txt';
   document.body.appendChild(a);
   try{a.click()}finally{a.remove();setTimeout(function(){URL.revokeObjectURL(href)},30000)}
   status.textContent=include.checked?'Bibliography prepared with private quotations.':'Bibliography prepared without quotations.';
   include.checked=false
  }catch(e){status.textContent='This browser could not prepare the download. Your shelves have not changed.'}
 };
 function checkStorage(){
  try{if(available&&localStorage.getItem(key)===baseline)return}catch(e){/* Read again and show the warning below. */}
  refresh();render();
  if(draft){draft.stale=true;message(problem,available?stale:unavailable)}
  else status.textContent=available?'Showing the latest shelves.':''
 }
 window.addEventListener('storage',function(ev){if(ev.key===key||ev.key===null)checkStorage()});
 window.addEventListener('pageshow',function(ev){if(ev.persisted){include.checked=false;checkStorage()}});
 function deepLink(){
  var hash=window.location&&window.location.hash||'';
  if(hash==='#saved'||hash==='#requests'||/^#find-pg-\d+$/.test(hash)){
   scope.value=hash==='#saved'?'saved':'';query.value=hash.startsWith('#find-')?hash.slice(6):'';
   category.value=hash==='#requests'?requestKind:'';include.checked=false;search();if(hash==='#requests')query.focus();else count.focus()
  }
 }
 refresh();render();root.hidden=false;deepLink();window.addEventListener('hashchange',deepLink)
})();
