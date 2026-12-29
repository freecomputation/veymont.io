/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
 'use strict';
 function by(id){return document.getElementById(id)}
 function make(tag,text){var node=document.createElement(tag);node.textContent=text;return node}
 var storage='veymont-entries';
 function entries(){
  try{
   var value=JSON.parse(localStorage.getItem(storage)||'{}');
   if(value&&typeof value==='object'&&!Array.isArray(value))return value
  }catch(e){}
  return null
 }
 function hasNote(e){return e&&(e.bookmark||e.note)}
 var index=by('my-verses'),panel=by('margin'),article=by('scripture');
 if(index){
  var books=JSON.parse(index.getAttribute('data-books')),limit=8,items=[],matches=[],picks=new Set();
  var launch=by('verse-practice'),deck=by('review-verses'),queue=[],roundSize=0;
  var cards=by('verse-cards'),clearPicks=by('verse-clear'),message=by('verse-practice-status');
  var priorData,reviewNeeded=false,filter=by('filter-verses'),only=by('just-bookmarks');
  function reviewable(row){
   return row.saved.bookmark===true&&row.text.length>0
  }
  function hint(text){
   return text.split(/\s+/).map(function(w){
    var m=w.match(/[a-z0-9]/i);return m?m[0]+'…':''
   }).filter(Boolean).join(' ')
  }
  function amount(n){return n+(n===1?' bookmark':' bookmarks')}
  function count(){
   by('verse-practice-count').textContent=!matches.length?'No matching bookmarks with saved verse text.':
    reviewNeeded?'Bookmarks changed. Check the list and pick verses again or use all matches.':
    picks.size?picks.size+' picked from '+amount(matches.length):'Ready to practise · '+amount(matches.length);
   clearPicks.hidden=!matches.length||(!picks.size&&!reviewNeeded);
   clearPicks.textContent=reviewNeeded?'Use all matches':'Clear picks';
   launch.disabled=cards.disabled=reviewNeeded||!matches.length;
   message.textContent=''
  }
  function chosen(){
   if(!currentData()||reviewNeeded)return [];
   return matches.filter(function(row){return !picks.size||picks.has(row.key)})
  }
  // Only these two strings leave the notebook. Treat even imported verse
  // text as untrusted. Closed details are not reliably expanded for print.
  function printable(rows){
   function escape(s){
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
   }
   return '<!doctype html><html lang="en"><head><meta charset="utf-8">'+
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Veymont · Memory cards</title><style>'+
    'body{margin:0 auto;padding:clamp(1rem,5vw,3rem);max-width:40rem;color:#38291e;background:#f8f0df;font:1.17rem/1.6 Georgia,serif;overflow-wrap:anywhere}'+
    'header{padding-bottom:1rem;border-bottom:3px double #ac885e}h1,h2,p{margin:.4rem 0}h1,h2{font-weight:400;line-height:1.2}'+
    'small{font:600 .77rem/1.5 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.12em;color:#78371f}'+
    'article{margin:1.25rem 0;border:1px solid #ccb48d;border-left:4px solid #944d32;background:#fffaf0;padding:clamp(1rem,4vw,2rem);break-inside:avoid}'+
    'details{border-top:1px solid #d7c5a9;margin-top:.6rem}summary{cursor:pointer;padding:.65rem 0;color:#78371f}'+
    'summary:focus-visible{outline:3px solid #78371f;outline-offset:3px}.letters{letter-spacing:.08em}.paper{display:none}'+
    '@media print{body{font-size:12pt;padding:0;max-width:none}body,article,small{color:black;background:white}header p,details{display:none}.paper{display:block}article{padding:1em;margin:1em 0;border:1px dashed #666}}'+
    '</style></head><body><header><small>Veymont · King James Version</small><h1>Memory cards</h1>'+
    '<p>Say each verse aloud. Try the first letters if you get stuck, then check the words. The printed copy includes every answer.</p></header><main>'+
    rows.map(function(row,i){
     var text=escape(row.text);
     return '<article><small>Card '+(i+1)+' of '+rows.length+'</small><h2>'+escape(row.title)+'</h2>'+
      '<details><summary>First letters</summary><p class="letters">'+escape(hint(row.text))+'</p></details>'+
      '<details><summary>Show verse</summary><p>'+text+'</p></details><p class="paper">'+text+'</p></article>'
    }).join('')+'</main></body></html>'
  }
  cards.onclick=function(){
   var rows=chosen(),address,a;
   if(!rows.length)return;
   function requested(){message.textContent='Download requested for '+amount(rows.length)+'. Open the HTML file in a browser.'}
   try{
    var blob=new Blob([printable(rows)],{type:'text/html;charset=utf-8'});
    if(window.offerLocalFile){
     message.textContent='';
     window.offerLocalFile(cards,blob,'Veymont-memory-cards.html','memory cards (HTML)',requested);
     return
    }
    address=URL.createObjectURL(blob);
    a=make('a','');a.href=address;a.download='Veymont-memory-cards.html';
    document.body.appendChild(a);a.click();
    requested()
   }catch(e){message.textContent='The download could not start. Try again in a browser that can save files.'}
   finally{
    if(a)a.remove();
    if(address)setTimeout(function(){URL.revokeObjectURL(address)},30000)
   }
  };
  function card(){
   var current=queue[0],heading=by('recall-heading');
   heading.textContent=current?current.title:'Review complete';
   by('recall-progress').textContent=current?
    (roundSize-queue.length)+' of '+roundSize+' remembered':
    'You’ve reviewed '+amount(roundSize)+'.';
   by('recall-question').hidden=!current;
   by('recall-answer').textContent='';
   by('recall-controls').hidden=true;
   by('recall-peek').hidden=false;
   heading.focus()
  }
  if(deck&&deck.showModal){
   launch.hidden=false;
   launch.onclick=function(){
    queue=chosen();
    if(!queue.length)return;
    roundSize=queue.length;
    deck.showModal();card()
   };
   by('recall-hint').onclick=function(){
    if(currentData()&&queue.length)by('recall-answer').textContent=hint(queue[0].text)
   };
   by('recall-show').onclick=function(){
    if(!currentData()||!queue.length)return;
    by('recall-answer').textContent=queue[0].text;
    by('recall-peek').hidden=true;
    by('recall-controls').hidden=false;
    by('recall-again').focus()
   };
   by('recall-again').onclick=function(){if(queue.length){queue.push(queue.shift());card()}};
   by('recall-known').onclick=function(){if(queue.length){queue.shift();card()}};
   by('recall-end').onclick=function(){deck.close()};
   deck.onclose=function(){
    queue=[];by('recall-answer').textContent='';
    if(items.length&&!launch.disabled)launch.focus();
    else if(items.length)filter.focus()
   }
  }
  function list(){
   var q=filter.value.toLowerCase().trim().replace(/^psalms\b/,'psalm'),marked=only.checked;
   var rows=items.filter(function(r){return (!marked||r.saved.bookmark)&&(!q||r.search.indexOf(q)>=0)});
   var box=by('verse-entries');box.textContent='';
   matches=rows.filter(reviewable);count();
   by('verse-count').textContent=rows.length?(rows.length===1?'1 saved verse':rows.length+' saved verses'):'No saved verses match.';
   rows.slice(0,limit).forEach(function(row){
    var record=row.saved,entry=make('article',''),link=make('a',row.title);
    link.href=row.url;entry.appendChild(link);
    if(record.bookmark)entry.appendChild(make('small','Bookmarked'));
    if(reviewable(row)){
     var label=make('label',''),cb=make('input','');
     label.className='verse-pick';cb.type='checkbox';cb.checked=picks.has(row.key);
     cb.setAttribute('aria-label','Use for practice · '+row.title);
     cb.onchange=function(){
      if(!currentData())return;
      reviewNeeded=false;
      if(cb.checked)picks.add(row.key);else picks.delete(row.key);
      count()
     };
     label.appendChild(cb);label.appendChild(document.createTextNode('Use for practice'));entry.appendChild(label)
    }
    if(row.text)entry.appendChild(make('p',row.text));
    if(record.note)entry.appendChild(make('p',record.note.slice(0,360)+(record.note.length>360?'…':'')));
    box.appendChild(entry)
   });
   by('more-verses').hidden=limit>=rows.length
  }
  // Recheck on use as well as on storage events. A restored notebook can
  // change in this same tab, and a storage event may still be in the queue.
  function currentData(){
   var raw=null,data;
   try{raw=localStorage.getItem(storage)}catch(e){}
   if(raw===priorData)return true;
   reviewNeeded=priorData!==undefined;
   priorData=raw;picks.clear();items=[];
   if(deck&&deck.open)deck.close();
   try{data=JSON.parse(raw)}catch(e){}
   if(!data||typeof data!=='object'||Array.isArray(data))data={};
   Object.keys(data).forEach(function(k){
    var saved=data[k];
    if(!/^(0|[1-9]\d?):[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(k)||
       !saved||typeof saved!=='object'||Array.isArray(saved)||!hasNote(saved)||
       (saved.bookmark!=null&&typeof saved.bookmark!=='boolean')||
       (saved.note!=null&&typeof saved.note!=='string')||
       (saved.text!=null&&typeof saved.text!=='string')||
       (saved.updated!=null&&typeof saved.updated!=='string'))return;
    var p=k.split(':'),book=books[+p[0]],text=(saved.text||'').trim();
    if(!book||+p[1]>book[2]||+p[2]>book[3][+p[1]-1]||text.length>2000)return;
    var title=(book[1]==='psalms'?'Psalm':book[0])+' '+p[1]+':'+p[2];
    items.push({key:k,saved:saved,text:text,title:title,url:'/bible/'+book[1]+'/'+p[1]+'#note-v'+p[2],search:(title+' '+text+' '+(saved.note||'')).toLowerCase()})
   });
   items.sort(function(a,b){return (b.saved.updated||'').localeCompare(a.saved.updated||'')});
   by('verse-practice-tools').hidden=!items.some(reviewable);
   by('verse-empty').hidden=!!items.length;by('verse-saved-list').hidden=!items.length;
   by('to-verses').hidden=false;list();
   return false
  }
  filter.oninput=only.onchange=function(){picks.clear();reviewNeeded=false;limit=8;list()};
  clearPicks.onclick=function(){
   picks.clear();reviewNeeded=false;list();
   if(launch.hidden)cards.focus();else launch.focus()
  };
  by('more-verses').onclick=function(){limit+=12;list()};
  currentData();window.addEventListener('pageshow',function(){if(currentData())list()});
  window.addEventListener('storage',function(e){if(e.key===storage||e.key===null)currentData()});
  return
 }
 if(!panel||!article)return;
 var b=panel.getAttribute('data-book'),c=panel.getAttribute('data-chapter'),id=panel.getAttribute('data-id'),prefix=b+':'+c+':',
     heading=(id==='psalms'?'Psalm':panel.getAttribute('data-name'))+' '+c+':',note=by('verse-note'),bookmark=by('mark-verse'),
     state=by('verse-saved'),collection=by('margin-passages'),
     selected=0,unsaved=false,snapshot='',buttons=[],texts=[],request=null;
 function identify(n,entry){
  var btn=buttons[n];if(!btn)return;
  var label=heading+n+(entry&&entry.bookmark?', bookmarked':'')+(entry&&entry.note?', with note':'');
  btn.setAttribute('aria-label',label);btn.title=label;
  btn.classList.toggle('marked',!!(entry&&entry.bookmark));
  btn.classList.toggle('annotated',!!(entry&&entry.note));
 }
 function update(entry){
  snapshot=JSON.stringify(entry||{});
  by('verse-sermon').href='/sermons#'+(hasNote(entry)?'from-verse-'+prefix+selected:'text-'+id+'-'+c+'-v'+selected);
  bookmark.setAttribute('aria-pressed',String(!!(entry&&entry.bookmark)));
  bookmark.textContent=entry&&entry.bookmark?'Remove bookmark':'Bookmark';
  identify(selected,entry)
 }
 function failure(message){state.textContent=message;unsaved=true;by('retry-note').hidden=false}
 function save(mark){
  var data=entries(),k=prefix+selected;
  if(!data){failure('Storage unavailable. Copy your note before leaving.');return}
  var old=data[k]||{};
  if(JSON.stringify(old)!==snapshot){failure('This verse changed in another tab. Copy this draft, then reload to see the newer note.');return}
  var entry={bookmark:mark?!old.bookmark:!!old.bookmark,note:note.value,text:texts[selected],updated:new Date().toISOString()};
  if(hasNote(entry))data[k]=entry;else delete data[k];
  try{localStorage.setItem(storage,JSON.stringify(data))}
  catch(e){failure('Unable to save. Copy this note before closing the page.');return}
  unsaved=false;by('retry-note').hidden=true;update(data[k]);
  state.textContent=hasNote(entry)?'Saved in My Notebook on this device.':'This verse has no saved note or bookmark.'
 }
 // Scripture remains ordinary selectable text. A single keyboard stop per verse
 // opens the same word choices as a pointer or a touch on an individual word.
 var trayVerse=by('tray-verse'),scroll=panel.querySelector('.tray-scroll'),
     verseWords=[],marks=[],sequence=0,start=-1,end=-1,sourceRequest=0,
     paneButtons=panel.querySelectorAll('[data-pane]'),cache={};
 function link(label,href){var a=make('a',label);a.href=href;return a}
 function paragraph(container,txt,cls){
  var element=make('p',txt);if(cls)element.className=cls;container.appendChild(element);return element
 }
 function act(title,handler){
  var el=make('button',title);el.type='button';el.onclick=handler;return el
 }
 function loadJSON(file){
  if(!cache[file]){
   cache[file]=fetch(file).then(function(r){if(!r.ok)throw Error();return r.json()})
    .catch(function(err){delete cache[file];throw err})
  }
  return cache[file]
 }
 var voiceBox=by('verse-voice');
 var voices=voiceBox?JSON.parse(voiceBox.getAttribute('data-voices')):[];
 function speaker(n){
  if(!voiceBox)return;
  voiceBox.textContent='';voiceBox.hidden=true;
  var span=voices.find(function(row){return n<=row[0]&&(id!=='proverbs'||n>=row[4])});
  if(!span)return;
  var details=make('details',''),part=span[3].split(':'),range=part[1].split('-'),
      book=id==='psalms'?'Psalm':panel.getAttribute('data-name'),ref=book+' '+span[3].replace('-','–'),
      lines=make('div',''),reading=false;
  details.appendChild(make('summary',(id==='proverbs'?'Read together · ':'In context · ')+span[1]));
  paragraph(details,span[2]);
  details.appendChild(link(ref+' · KJV','/bible/'+id+'/'+part[0]+'#v'+part[1]));
  lines.setAttribute('aria-live','polite');details.appendChild(lines);
  details.ontoggle=function(){
   if(!details.open||reading)return;
   reading=true;lines.textContent='Opening '+ref+'…';
   loadJSON('/scripture/'+id+'.json').then(function(chapters){
    lines.textContent='';
    chapters[part[0]-1].slice(range[0]-1,+(range[1]||range[0])).forEach(function(t,i){
     var row=paragraph(lines,'');
     row.appendChild(make('sup',(+range[0]+i)+' '));
     row.appendChild(document.createTextNode(t))
    })
   }).catch(function(){reading=false;lines.textContent='Open the chapter above, or close and reopen this note to try again.'})
  };
  voiceBox.appendChild(details);voiceBox.hidden=false
 }
 function normalized(t){return String(t).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
 // Compare the normalized word sequence, then recover exact character offsets
 // only for the visible results. Matching never crosses a verse boundary.
 function countPhrase(text,term){
  if(!term)return 0;
  var source=' '+normalized(text)+' ',needle=' '+term+' ',hits=0,at=-1;
  while((at=source.indexOf(needle,at+1))>=0)hits++;
  return hits
 }
 function rangesFor(text,term){
  var words=[],rx=/[a-z0-9]+(?:['’]+[a-z0-9]+)*/ig,m;
  while((m=rx.exec(text)))words.push({key:normalized(m[0]),a:m.index,z:rx.lastIndex});
  var phrase=term.split(' '),spans=[];
  words.forEach(function(w,i){
   if(w.key===phrase[0]&&phrase.every(function(t,j){return words[i+j]&&words[i+j].key===t})){
    spans.push([w.a,words[i+phrase.length-1].z])
   }
  });
  return spans
 }
 function searchVolumes(volumes,term,only){
  var results=[],count=0;
  volumes.forEach(function(book){
   book.chapters.forEach(function(lines,ch){
    if(only&&only!==ch+1)return;
    lines.forEach(function(text,i){
     var hits=countPhrase(text,term);
     if(!hits)return;
     count+=hits;
     results.push({book:book,ch:ch+1,v:i+1,text:text,hits:hits})
    })
   })
  });
  return {results:results,count:count}
 }
 function writeInNote(value){
  var addition=(note.value?'\n\n':'')+value+'\n',data=entries();
  show('note');note.focus();
  if(!data||JSON.stringify(data[prefix+selected]||{})!==snapshot){
   failure(!data?'Storage unavailable. Your writing is unchanged.':'Another tab changed this note. Copy your draft and reload before adding a source.');return
  }
  if(note.value.length+addition.length>note.maxLength){
   state.textContent='There is not enough room in this note. Your existing writing is unchanged.';return
  }
  note.setRangeText(addition,note.value.length,note.value.length,'end');
  note.scrollTop=note.scrollHeight;save(false)
 }
 function cite(a,title){
  var button=act('Cite in note',function(){
   writeInNote(heading+selected+' · '+title+'\n'+a.href)
  });
  button.className='source-button';button.setAttribute('aria-label','Cite in note · '+title);
  a.parentNode.appendChild(button)
 }
 var field=by('phrase-input'),scope=by('phrase-scope'),summary=by('phrase-summary'),list=by('phrase-list');
 function resultLine(container,book,ch,v,term){
  var text=book.chapters[ch-1][v-1],red=book.red[ch+':'+v]||[],hits=term?rangesFor(text,term):[],
      p=paragraph(container,''),edges=[0,text.length];
  p.appendChild(make('sup',v+' '));
  red.concat(hits).forEach(function(r){edges.push(r[0],r[1])});
  edges.sort(function(a,b){return a-b});
  for(var i=1;i<edges.length;i++){
   var left=edges[i-1],right=edges[i];
   if(left===right)continue;
   var within=function(r){return r[0]<=left&&left<r[1]};
   var node=document.createTextNode(text.slice(left,right));
   if(hits.some(within)){var mark=make('mark','');mark.appendChild(node);node=mark}
   if(red.some(within)){var b=make('b','');b.className='christ';b.appendChild(node);node=b}
   p.appendChild(node)
  }
 }
 function displayMatches(search,term){
  var all=search.results,groups=new Map(),results=all;
  var totals=search.count+' occurrence'+(search.count===1?'':'s')+' in '+all.length+' verse'+(all.length===1?'':'s');
  summary.textContent=totals+' · “'+term+'”';
  if(!all.length)return;
  all.forEach(function(r){groups.set(r.book,(groups.get(r.book)||0)+1)});
  if(groups.size>1){
   var filter=make('select','');
   filter.setAttribute('aria-label','Limit matches to a book');
   filter.add(new Option('All matching books',''));
   groups.forEach(function(n,book){filter.add(new Option(book.name+' ('+n+')',book.id))});
   filter.onchange=function(){results=filter.value?all.filter(function(r){return r.book.id===filter.value}):all;draw(0,false)};
   list.appendChild(filter)
  }
  var page=make('div','');list.appendChild(page);
  function draw(offset,focus){
   page.textContent='';
   var limit=Math.min(offset+5,results.length),info=paragraph(page,(offset+1)+'–'+limit+' of '+results.length,'small');
   info.tabIndex=-1;
   results.slice(offset,limit).forEach(function(r){
    var book=r.book,ch=r.ch,v=r.v,lines=book.chapters[ch-1],url='/bible/'+book.id+'/'+ch+'#v'+v,
        ref=(book.id==='psalms'?'Psalm':book.name)+' '+ch+':'+v,entry=make('div','');
    entry.className='match-entry';entry.appendChild(link(ref,url));
    resultLine(entry,book,ch,v,term);
    var actions=make('div','');actions.className='phrase-actions';
    var quote=act('Quote in note',function(){writeInNote('“'+r.text+'” ('+ref+', KJV)')});
    quote.setAttribute('aria-label','Quote '+ref+' in note');actions.appendChild(quote);
    actions.appendChild(link('Sermon','/sermons#text-'+book.id+'-'+ch+'-v'+v));
    actions.appendChild(link('Compare','/desk-tools#research/'+encodeURIComponent(heading+selected+'; '+ref)));
    entry.appendChild(actions);
    if(lines.length>1){
     var context=make('details','');context.appendChild(make('summary','Read in context'));
     context.ontoggle=function(){
      if(!context.open||context.children.length>1)return;
      for(var n=Math.max(1,v-1);n<=Math.min(lines.length,v+1);n++)resultLine(context,book,ch,n,n===v?term:'')
     };
     entry.appendChild(context)
    }
    page.appendChild(entry)
   });
   var nav=make('div','');nav.className='phrase-actions';
   if(offset)nav.appendChild(act('Previous results',function(){draw(offset-5,true)}));
   if(limit<results.length)nav.appendChild(act('Next results',function(){draw(limit,true)}));
   page.appendChild(nav);if(focus)info.focus()
  }
  draw(0,false)
 }
 function resetSearch(){
  sequence++;list.textContent='';summary.textContent=''
 }
 function uses(){
  resetSearch();
  var term=normalized(field.value),area=scope.value,ticket=sequence;
  if(!term){summary.textContent='Enter a word or phrase.';return}
  summary.textContent='Checking the KJV…';
  var ids=area==='all'?['ot','nt']:[area==='ot'||area==='nt'?area:id];
  Promise.all(ids.map(function(key){return loadJSON('/margin-text/'+key)})).then(function(packs){
   if(ticket!==sequence)return;
   displayMatches(searchVolumes([].concat.apply([],packs),term,area==='chapter'?+c:0),term)
  }).catch(function(){if(ticket===sequence)summary.textContent='Unable to load these readings. Choose Find to retry.'})
 }
 field.oninput=resetSearch;
 field.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();uses()}};
 scope.onchange=function(){if(field.value.trim())uses()};
 by('phrase-go').onclick=uses;
 function choose(i){
  if(i<0){start=end=-1}
  else if(start<0||end>=0||start===i){start=i;end=-1}
  else end=i;
  var lo=end<0?start:Math.min(start,end),hi=end<0?start:Math.max(start,end);
  marks.forEach(function(el,j){el.setAttribute('aria-pressed',String(j>=lo&&j<=hi))});
  by('tray-term').hidden=lo<0;
  if(lo<0){field.value='';resetSearch();return}
  var phrase=verseWords.slice(lo,hi+1).join(' '),term=normalized(phrase);
  by('term-name').textContent=phrase;wordViewing(term);
  by('term-quote').onclick=function(){
   // Copy the actual KJV punctuation between the two chosen words.
   var excerpt=document.createRange();
   excerpt.setStartBefore(marks[lo]);excerpt.setEndAfter(marks[hi]);
   writeInNote('“'+excerpt.toString()+'” ('+heading+selected+', KJV)')
  };
  field.value=phrase;
  gloss(term,by('term-gloss'),lo,hi);wordbook(term);uses()
 }
 by('term-clear').onclick=function(){choose(-1);if(marks.length)marks[0].focus()};
 function copyVerse(n,i){
  scope.value='book';trayVerse.textContent='';start=end=-1;marks=[];verseWords=[];
  var copy=by('v'+n).cloneNode(true);copy.querySelector('sup').remove();
  Array.prototype.forEach.call(copy.querySelectorAll('[data-word]'),function(w,j){
   var token=w.textContent,item=act(token,function(){show('study',false);choose(j)});
   item.setAttribute('aria-pressed','false');w.parentNode.replaceChild(item,w);
   item.tabIndex=j===0?0:-1;
   item.onfocus=function(){marks.forEach(function(w){w.tabIndex=w===item?0:-1})};
   item.onkeydown=function(e){
    var dest={ArrowLeft:j-1,ArrowRight:j+1,Home:0,End:marks.length-1}[e.key];
    if(typeof dest==='number'){e.preventDefault();if(marks[dest])marks[dest].focus()}
   };
   marks.push(item);verseWords.push(token)
  });
  while(copy.firstChild)trayVerse.appendChild(copy.firstChild);
  choose(i)
 }
 // Video recommendations are an editorial index. The browser filters locally,
 // without sending the selected word, the verse, or private notes to a player.
 var viewing=by('watch-verse'),choice=by('watch-topic'),listing=by('watch-selections'),notice=by('watch-status'),
     wordVideo=by('watch-word'),ranges=JSON.parse(viewing.getAttribute('data-spans')||'[]'),videoRequest=0;
 function subjectChoice(term){
  var groups={
   'Faith':'believe believeth believed believing faith faithful',
   'Grace':'grace gracious',
   'New birth':'born birth',
   'Assurance':'assurance everlasting',
   'Salvation':'saved salvation saviour save',
   'Love':'love loved loveth charity',
   'Mercy':'mercy merciful',
   'Prayer':'prayer pray prayed prayers praying',
   'Election':'elect election chosen',
   'Predestination':'predestinate predestinated predestination',
   'Resurrection':'resurrection risen',
   'Baptism':'baptism baptized baptize',
   'Crucifixion':'crucified crucify cross',
   'Creation':'created creator creation',
   'Kingdom of God':'kingdom kingdoms',
   'Repentance':'repent repentance',
   'Forgiveness':'forgive forgiveness forgiven',
   'Scripture':'scripture scriptures',
   'Interpretation':'interpretation study',
   'Redemption':'redeemed redemption',
   'Holy Spirit':'spirit ghost',
   'Sin':'sin sins sinner',
   'Shepherd':'shepherd sheep',
   'Jesus Christ':'christ jesus',
   'Trust':'trust trusted',
   'Fear':'fear afraid'
  };
  if(['holy spirit','holy ghost'].includes(term))return 'Holy Spirit';
  if(['everlasting life','eternal life'].includes(term))return 'Assurance';
  if(term==='born again')return 'New birth';
  if(term==='kingdom of god')return 'Kingdom of God';
  return Object.keys(groups).find(function(topic){return topic.toLowerCase()===term||groups[topic].split(' ').includes(term)})
 }
 function wordViewing(term){
  var name=subjectChoice(term);
  wordVideo.textContent='';wordVideo.hidden=!name;
  if(name)wordVideo.appendChild(act('Watch · '+name,function(){show('watch',true,name);choice.focus({preventScroll:true})}))
 }
 function matchesVerse(row,n){
  return row.refs.some(function(key){
   var ref=key.split('/');if(ref[0]!==id||+ref[1]!==+c)return false;
   if(!ref[2]||!n)return true;
   var bounds=ref[2].split('-').map(Number);
   return n>=bounds[0]&&n<=(bounds[1]||bounds[0])
  })
 }
 function viewingRows(guide){
  var rows=[];
  guide.rows.forEach(function(row){
   if(!row.scenes){rows.push(row);return}
   row.scenes.forEach(function(scene){
    rows.push({slug:row.slug,by:row.by,kind:'Film scene · JESUS',title:scene.title,why:scene.why,
     refs:scene.refs,subjects:scene.subjects,passages:scene.passages,relation:row.relation,scene:scene})
   })
  });
  return rows
 }
 function viewingEntry(row,guide){
  var who=guide.people[row.teacher],item=make('article',''),title=make('h4','');
  var origin=who&&selected&&matchesVerse(row,selected)?'#reading/'+id+'/'+c+'/'+selected:'';
  var primary=link(row.title,row.scene?row.scene.url:'/watch/'+row.slug+origin);
  if(row.scene){primary.target='_blank';primary.rel='noreferrer';primary.setAttribute('aria-label',row.title+' · Watch at Jesus Film Project in a new tab')}
  title.appendChild(primary);
  var kind=row.kind+(row.scope?' · '+row.scope:'')+(row.duration?' · '+row.duration:'');
  paragraph(item,kind,'view-kind');item.appendChild(title);
  if(who){
   var name=link(who.name,'/watch/teachers/'+row.teacher);
   name.className='view-speaker';item.appendChild(name);
   var scope={teacher:'Tradition',publisher:'Publisher',channel:'Channel',ministry:'Ministry',approach:'Approach'}[who.scope];
   paragraph(item,(scope?scope+' · ':'')+who.label,'view-school');
  }else paragraph(item,row.by,'view-school');
  if(row.why)paragraph(item,row.why,'view-why');
  if(who&&row.relation==='Companion')paragraph(item,'The school paired this teaching with the reading for comparison. The speaker may use a different passage.','view-school');
  var refs=make('p',row.relation+' · ');refs.className='view-references';
  row.refs.forEach(function(key,i){
   var r=key.split('/');
   if(i)refs.appendChild(document.createTextNode(' · '));
   refs.appendChild(link(row.passages[i],'/bible/'+r[0]+'/'+r[1]+(r[2]?'#v'+r[2]:'')))
  });
  item.appendChild(refs);
  if(row.scene){
   paragraph(item,'The scene opens at Jesus Film Project in a new tab. English film · Good News Translation. Reading · KJV.','view-school');
   var full=link('Watch the full film on Veymont','/watch/jesus');
   full.className='view-full-film';item.appendChild(full)
  }else if(row.slug==='jesus')paragraph(item,'English film · Good News Translation. Companion reading · KJV.','view-school');
  return item
 }
 function renderViewing(guide,topic){
  var seen=new Set(),topics=new Set(),here=[],near=[];
  listing.textContent='';
  var catalogue=viewingRows(guide);
  var compare=by('watch-compare');
  if(compare)compare.href='/watch/passages#'+id+'/'+c+'/'+selected;
  catalogue.forEach(function(row){
   row.subjects.forEach(function(t){topics.add(t)});
   if(matchesVerse(row,selected))here.push(row);
   else if(matchesVerse(row,0))near.push(row);
  });
  choice.textContent='';
  var current=make('option',heading+selected+' · Related studies');current.value='';choice.appendChild(current);
  Array.from(topics).sort().forEach(function(t){var option=make('option',t);option.value=t;choice.appendChild(option)});
  if(!topics.has(topic))topic='';
  choice.value=topic;choice.disabled=false;
  var entries=topic?catalogue.filter(function(r){return r.subjects.includes(topic)}):here;
  function section(title,items){
   items=items.filter(function(r){var key=r.scene?r.scene.url:r.slug;if(seen.has(key))return false;seen.add(key);return true});
   if(!items.length)return;
   listing.appendChild(make('h3',title));
   var pos=0;
   function more(){
    var first=pos,stop=Math.min(items.length,pos+5),next;
    for(;pos<stop;pos++){
     var row=viewingEntry(items[pos],guide);
     if(pos===first)next=row;
     listing.appendChild(row)
    }
    if(first&&next)next.querySelector('h4 a').focus();
    if(pos<items.length){
     var button=act('Show more · '+(items.length-pos)+' remaining',function(){button.remove();more()});
     button.className='view-more';listing.appendChild(button)
    }
   }
   more()
  }
  var related=new Set();
  here.forEach(function(row){row.subjects.forEach(function(t){related.add(t)})});
  if(related.size){
   var routes=make('div','');routes.className='view-subjects';
   Array.from(related).slice(0,6).forEach(function(t){
    var option=act(t,function(){renderViewing(guide,t===topic?'':t);choice.focus({preventScroll:true});scroll.scrollTop=0});
    option.setAttribute('aria-pressed',String(t===topic));routes.appendChild(option)
   });
   listing.appendChild(routes)
  }
  notice.textContent=topic?entries.length+(entries.length===1?' selection':' selections')+' on '+topic+'.':
   entries.length?'Choose a title to open it. Select a teacher for background and sources.':'No selection for this verse yet. Choose a subject to explore the collection.';
  section('Teachers on video',entries.filter(function(r){return r.kind.indexOf('Video')===0}));
  section('Films and studies',entries.filter(function(r){return !r.teacher}));
  section('Listen',entries.filter(function(r){return r.kind==='Audio sermon'}));
  if(!topic&&!here.length)section('Elsewhere in this chapter',near);
  if(topic){
   var back=act('Return to '+heading+selected,function(){renderViewing(guide,'');choice.focus({preventScroll:true});scroll.scrollTop=0});
   back.className='view-more';listing.prepend(back)
  }
 }
 function readViewing(topic){
  var ticket=++videoRequest,n=selected;
  choice.disabled=true;choice.textContent='';listing.textContent='';notice.textContent='Opening the study guide…';
  loadJSON('/watch/verse-guide.json').then(function(guide){
   if(ticket===videoRequest&&n===selected&&activePane==='watch')renderViewing(guide,topic)
  }).catch(function(){
   if(ticket!==videoRequest||n!==selected||activePane!=='watch')return;
   notice.textContent='The viewing guide could not load. Check your connection or open the Lecture Hall.';
   listing.appendChild(act('Try again',function(){readViewing(topic)}))
  })
 }
 choice.onchange=function(){readViewing(choice.value)};
 viewing.onclick=function(){show('watch');choice.focus({preventScroll:true})};

 var activePane='',before=by('verse-before'),after=by('verse-after');
 function show(which,reset,topic){
  activePane=which;
  Array.prototype.forEach.call(paneButtons,function(button){
   var k=button.getAttribute('data-pane');
   by('tray-'+k).hidden=k!==which;
   button.setAttribute('aria-pressed',String(k===which))
  });
  if(reset!==false)scroll.scrollTop=0;
  viewing.hidden=which==='watch'||which==='note'||!ranges.some(function(span){return selected>=span[0]&&selected<=span[1]});
  if(which==='watch')readViewing(topic);
  by('hear-verse').classList.toggle('viewing-hidden',which==='watch');
  if(which==='refs'&&!collection.firstChild)references();
  if(which==='language'&&!by('tray-language').firstChild)language()
 }
 Array.prototype.forEach.call(paneButtons,function(button){
  button.onclick=function(){show(button.getAttribute('data-pane'))}
 });
 function close(switching){
  if(unsaved&&!window.confirm('This note could not be saved. Discard the unsaved draft?'))return false;
  if(request){request.abort();request=null}
  if(selected){
   var btn=buttons[selected];btn.setAttribute('aria-expanded','false');
   by('v'+selected).classList.remove('annotating')
  }
  sourceRequest++;sequence++;
  if(!switching){
   if(panel.open&&panel.close)panel.close();
   panel.removeAttribute('open');document.documentElement.classList.remove('tray-open');
   panel.hidden=true
  }
  unsaved=false;selected=0;return true
 }
 var originalTab=panel.querySelector('[data-pane="language"]');
 var languages=JSON.parse(originalTab.getAttribute('data-language-map')||'{}');
 function open(n,focus,i,step){
  if(!buttons[n]||!close(!!step))return;
  selected=n;speaker(n);panel.setAttribute('data-verse',String(n));
  before.disabled=!buttons[n-1];after.disabled=!buttons[n+1];
  before.parentNode.hidden=before.disabled&&after.disabled;
  if(+b<39)originalTab.textContent=languages[n]==='mixed'?'Languages':languages[n]==='arc'?'Aramaic':'Hebrew';
  if(by('chapter'))try{
   localStorage.setItem('veymont-chapter',JSON.stringify({url:location.pathname,name:by('chapter').textContent,verse:n,last:n}))
  }catch(e){}
  var data=entries(),entry=data&&data[prefix+n],row=by('v'+n);
  by('verse-name').textContent=heading+n;
  note.value=entry&&entry.note||'';update(entry);
  state.textContent=data?'Notes save in this browser as you write.':'Storage unavailable. Copy any writing before leaving.';
  by('retry-note').hidden=true;
  by('verse-tools').href='/desk-tools#read/'+b+'/'+c+'/'+n;
  collection.textContent='';by('verse-places').hidden=true;by('verse-places').open=false;by('tray-language').textContent='';
  buttons[n].setAttribute('aria-expanded','true');
  row.classList.add('annotating');
  copyVerse(n,i==null?-1:i);
  panel.dispatchEvent(new CustomEvent('versechange',{detail:n}));
  show(step?activePane:focus==='watch'?'watch':(focus||entry&&entry.note&&i==null?'note':i==null?'refs':'study'));
  if(/^#note-v[1-9]\d*$/.test(location.hash)){
   try{history.replaceState(history.state,'','#note-v'+n)}catch(e){}
  }
  if(step){
   var target=step<0?before:after;
   if(target.disabled)target=step<0?after:before;
   target.focus({preventScroll:true});
   row.scrollIntoView({block:'nearest'});
   return
  }
  panel.hidden=false;
  if(panel.showModal)panel.showModal();else panel.setAttribute('open','');
  document.documentElement.classList.add('tray-open');
  scroll.scrollTop=0;
  if(focus==='watch')panel.querySelector('[data-pane="watch"]').focus({preventScroll:true});
  else if(focus)note.focus()
 }
 before.onclick=function(){open(selected-1,false,null,-1)};
 after.onclick=function(){open(selected+1,false,null,1)};
 function dismiss(){
  var current=selected;
  if(close()&&current)buttons[current].focus({preventScroll:true})
 }
 panel.oncancel=function(e){e.preventDefault();dismiss()};
 panel.onclick=function(e){
  if(e.target!==panel)return;
  var r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
 };
 panel.addEventListener('click',function(e){
  var a=e.target.closest('a');
  if(a&&a.pathname===location.pathname&&a.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   if(!close())e.preventDefault()
  }
 });
 // Each brief sense points to a reading that illustrates it.
 var glossary={
  'atonement':['Reconciliation or the making of amends. In the law, follow what the priest does and the forgiveness that follows.','Leviticus 4:26','leviticus/4#v26'],
  'burnt offering':['An offering consumed on the altar. Contrast the priest’s portion of the meat offering in the next chapter.','Leviticus 1:4','leviticus/1#v4'],
  'meat offering':['A gift of food. The ingredients in this passage begin with fine flour, oil and frankincense.','Leviticus 2:1','leviticus/2#v1'],
  'meat':['Food in general. The herbs and fruit given for meat in Genesis illustrate the older sense.','Genesis 1:29','genesis/1#v29'],
  'holiness':['Being set apart to God. Read the inscription on the plate worn by the high priest. Then follow the call to be holy into the fields of Leviticus 19.','Exodus 28:36','exodus/28#v36'],
  'holy':['Set apart or consecrated. Ask whose presence makes the ground under Moses holy.','Exodus 3:5','exodus/3#v5'],
  'congregation':['People assembled together. In the wilderness, pay attention to the occasions when the princes alone are summoned.','Numbers 10:3','numbers/10#v3'],
  'tabernacle':['A tent or dwelling. The curtains are part of a sanctuary where God will dwell among his people.','Exodus 25:9','exodus/25#v9'],
  'scapegoat':['The live goat sent into the wilderness bearing Israel’s confessed iniquities. Follow the two goats separately.','Leviticus 16:10','leviticus/16#v10'],
  'shewbread':['Bread set on the table before the LORD. Leviticus 24:5–6 describes twelve cakes arranged in two rows.','Exodus 25:30','exodus/25#v30'],
  'shew':['Show, make known or point out.','Exodus 33:18','exodus/33#v18'],
  'stranger':['Often a foreigner living among a people. Consider the memory Israel must bring to its treatment of the stranger.','Leviticus 19:34','leviticus/19#v34'],
  'nazarite':['A person set apart to the LORD by a vow. Either a man or a woman could take it.','Numbers 6:2','numbers/6#v2'],
  'brasen':['Made of brass when describing the serpent Moses set upon a pole.','2 Kings 18:4','2-kings/18#v4'],
  'serpent':['A snake. In John, Jesus draws attention to the lifting up of the serpent in the wilderness.','John 3:14','john/3#v14'],
  'begotten':['Brought forth as a child. In John, read the description of the Son alongside the language of Father and glory.','John 1:14','john/1#v14'],
  'only begotten':['John uses this expression of the Son in relation to the Father. Compare the children of God in verses 12 and 13.','John 1:14','john/1#v14'],
  'everlasting life':['Life without end. John speaks of a present possession as well as a future resurrection.','John 6:47','john/6#v47'],
  'believeth':['Believes. The ending marks what he, she or it does. Observe the object of belief in the sentence.','John 3:16','john/3#v16'],
  'whosoever':['Whoever, anyone who. Follow the word through the rest of the clause to see which people the writer describes.','John 3:16','john/3#v16'],
  'world':['John can speak of the world made through the Word and of a world that failed to know him in the same verse.','John 1:10','john/1#v10'],
  'love':['John illustrates love by the sending of the Son and then draws a conclusion about how believers ought to treat each other.','1 John 4:10','1-john/4#v10'],
  'grace':['Favour freely shown. In Romans watch what happens to the description of a gift when a debt is owed.','Romans 4:4','romans/4#v4'],
  'faith':['Trust or confidence. Hebrews describes faith and then illustrates it by what particular people did.','Hebrews 11:1','hebrews/11#v1'],
  'charity':['Love. In the description Paul gives, notice the patience and kindness shown to another person.','1 Corinthians 13:4','1-corinthians/13#v4'],
  'prevent':['In older usage, to go before or precede. Compare the order of the dead and the living.','1 Thessalonians 4:15','1-thessalonians/4#v15'],
  'conversation':['Often a manner of life or conduct. Look for the actions neighbours can see.','1 Peter 2:12','1-peter/2#v12'],
  'quick':['Living or alive when contrasted with the dead.','Acts 10:42','acts/10#v42'],
  'quicken':['To give life or revive.','Psalm 119:25','psalms/119#v25'],
  'suffer':['Can mean to allow. Compare the following instruction about forbidding the children.','Mark 10:14','mark/10#v14'],
  'careful':['In this setting, anxious or full of care. Read the invitation to prayer that follows.','Philippians 4:6','philippians/4#v6'],
  'peculiar':['Belonging especially to someone. Israel is called a treasure belonging to the LORD.','Exodus 19:5','exodus/19#v5'],
  'by and by':['Can mean immediately, as when the hearer takes offence under persecution.','Matthew 13:21','matthew/13#v21'],
  'let':['Often to allow. In the older expression about one who now letteth, it means to hinder.','2 Thessalonians 2:7','2-thessalonians/2#v7'],
  'thee':['You, one person addressed as the object. Compare the singular and plural forms in Jesus’ words to Peter.','Luke 22:32','luke/22#v32'],
  'thou':['You, one person addressed as the subject.','Luke 22:32','luke/22#v32'],
  'ye':['You, several people addressed as the subject. Notice the shift from thou to ye in this conversation.','John 3:7','john/3#v7'],
  'thy':['Your, addressed to one person.','Matthew 6:10','matthew/6#v10'],
  'wherefore':['May ask why, or introduce a conclusion meaning therefore.','Hebrews 12:1','hebrews/12#v1'],
  'sore':['As an adverb, greatly or severely. The next verse shows the effect of Peninnah’s words on Hannah.','1 Samuel 1:6','1-samuel/1#v6'],
  'handmaid':['A female servant. Notice how Hannah uses the word of herself as she addresses Eli.','1 Samuel 1:16','1-samuel/1#v16'],
  'hitherto':['Up to this point. Samuel gives the people a stone to remind them how far the LORD has brought them.','1 Samuel 7:12','1-samuel/7#v12'],
  'beforetime':['Formerly. The narrator pauses to explain the older name for a prophet.','1 Samuel 9:9','1-samuel/9#v9'],
  'seer':['An earlier designation for a prophet in Israel. The writer explains why the young men use this name.','1 Samuel 9:9','1-samuel/9#v9'],
  'anointed':['Set apart by anointing with oil. Ask who pours it and who appoints the king.','1 Samuel 10:1','1-samuel/10#v1'],
  'vial':['A small vessel. Samuel pours oil from it upon Saul’s head.','1 Samuel 10:1','1-samuel/10#v1'],
  'therewith':['With it. Samuel asks what gift he has accepted that might have blinded him to an injustice.','1 Samuel 12:3','1-samuel/12#v3'],
  'hearken':['Listen and give heed. Samuel places it alongside obeying the voice of the LORD.','1 Samuel 15:22','1-samuel/15#v22'],
  'countenance':['A face or visible appearance. Samuel is looking at a prospective king.','1 Samuel 16:7','1-samuel/16#v7'],
  'greaves':['Armour worn on the lower legs. Look at the order in which the writer describes Goliath’s equipment.','1 Samuel 17:6','1-samuel/17#v6'],
  'scrip':['A bag for carrying provisions or other small items. David puts his five stones in a shepherd’s bag.','1 Samuel 17:40','1-samuel/17#v40'],
  'covenant':['A solemn bond with obligations. Follow the promise between Jonathan and David into the next generation in 2 Samuel 9.','1 Samuel 18:3','1-samuel/18#v3'],
  'privily':['Secretly or without being noticed. Saul leaves the cave unaware of what David has done.','1 Samuel 24:4','1-samuel/24#v4'],
  'skirt':['The edge or lower part of a garment. What proof can David hold up after Saul leaves?','1 Samuel 24:4','1-samuel/24#v4'],
  'gird':['Fasten round the body, as when preparing to carry a sword.','1 Samuel 25:13','1-samuel/25#v13'],
  'abode':['As a verb, stayed or remained. Watch which men stay behind.','1 Samuel 25:13','1-samuel/25#v13'],
  'parched corn':['Grain dried or roasted by heat. It appears among the provisions Abigail sends to David.','1 Samuel 25:18','1-samuel/25#v18'],
  'host':['An army in the account of Saul’s camp. Abner is its captain.','1 Samuel 26:5','1-samuel/26#v5'],
  'tarrieth':['Stays or waits. David considers the share of the man who remains with the supplies.','1 Samuel 30:24','1-samuel/30#v24'],
  'stuff':['Baggage or supplies. David names the work of the men who guard it when he divides the spoil.','1 Samuel 30:24','1-samuel/30#v24'],
  'hither':['To this place. The messenger has brought two objects from Gilboa to David.','2 Samuel 1:10','2-samuel/1#v10'],
  'ephod':['A garment worn in worship. Notice the material named in this account of David and the ark.','2 Samuel 6:14','2-samuel/6#v14'],
  'house':['A building, a household or a line of descendants. In Nathan’s message, keep track of who will build for whom.','2 Samuel 7:11','2-samuel/7#v11'],
  'stablish':['Establish or make firm. Nathan’s promise concerns the continuance of a throne.','2 Samuel 7:13','2-samuel/7#v13'],
  'eveningtide':['Evening time. The narrator gives both the hour and the place where David walked.','2 Samuel 11:2','2-samuel/11#v2'],
  'save':['When it introduces an exception, this means except. Count what the poor man owned in Nathan’s parable.','2 Samuel 12:3','2-samuel/12#v3'],
  'ewe lamb':['A young female sheep. Nathan describes the lamb’s place in the poor man’s family.','2 Samuel 12:3','2-samuel/12#v3'],
  'divers':['Various or different. The description of Tamar’s garment tells us something of her position in the royal household.','2 Samuel 13:18','2-samuel/13#v18'],
  'must needs':['Must inevitably. The woman of Tekoah uses the image of spilt water to press a point about death.','2 Samuel 14:14','2-samuel/14#v14'],
  'controversy':['A dispute to be heard and judged. Absalom puts himself in the path of those seeking a hearing.','2 Samuel 15:2','2-samuel/15#v2'],
  'suit':['A case or petition brought before a judge. Listen to the office Absalom wishes he held.','2 Samuel 15:4','2-samuel/15#v4'],
  'corn':['Grain. The woman spreads ground grain over the covering of the well.','2 Samuel 17:19','2-samuel/17#v19'],
  'dale':['A valley. Absalom raises a memorial to himself in the king’s dale.','2 Samuel 18:18','2-samuel/18#v18'],
  'suffered':['Here, allowed or permitted. Notice how the negatives describe Rizpah’s unbroken watch.','2 Samuel 21:10','2-samuel/21#v10'],
  'brake':['Past tense of break. David’s men break through the Philistine force for water.','2 Samuel 23:16','2-samuel/23#v16'],
  'stay':['Stop or restrain. The command to the angel follows the words saying that enough has been done.','2 Samuel 24:16','2-samuel/24#v16'],
  'the way of all the earth':['An expression for dying. David gives his charge to Solomon as his own death approaches.','1 Kings 2:2','1-kings/2#v2'],
  'discern':['Distinguish one thing from another. Solomon asks to recognise the difference between good and bad in judging a case.','1 Kings 3:9','1-kings/3#v9'],
  'understanding heart':['Solomon describes the capacity he needs to hear and decide cases on behalf of the people.','1 Kings 3:9','1-kings/3#v9'],
  'bowels':['The inward parts, used here in describing the force of a mother’s compassion for her son.','1 Kings 3:26','1-kings/3#v26'],
  'in no wise':['By no means, or under no circumstances. The mother’s plea is repeated in the king’s verdict.','1 Kings 3:26','1-kings/3#v26'],
  'hew':['Cut or shape by striking. Solomon asks for workers skilled in cutting timber.','1 Kings 5:6','1-kings/5#v6'],
  'levy':['Here, a body of men called up for labour. Follow the numbers and the rotation of workers in the next verse.','1 Kings 5:13','1-kings/5#v13'],
  'by courses':['In turns or shifts. One group serves in Lebanon while two groups are at home.','1 Kings 5:14','1-kings/5#v14'],
  'oracle':['In the account of the temple this is the inner room, identified as the most holy place.','1 Kings 6:16','1-kings/6#v16'],
  'chapiters':['The capitals or top pieces set on pillars. The verse describes both their position and their height.','1 Kings 7:16','1-kings/7#v16'],
  'molten sea':['A great round basin cast in metal. The writer describes it by its width, height and circumference.','1 Kings 7:23','1-kings/7#v23'],
  'lavers':['Basins for washing. Compare the different uses of the lavers and the sea in 2 Chronicles 4:6.','1 Kings 7:38','1-kings/7#v38'],
  'traffick':['Trade or commerce. The account of Solomon’s income mentions merchants who deal in spices.','1 Kings 10:15','1-kings/10#v15'],
  'clave':['Here, held fast or clung to. The writer names what bound Solomon to these women.','1 Kings 11:2','1-kings/11#v2'],
  'yoke':['A burden of service pictured as a load borne under a bar. The people ask Rehoboam to lighten it.','1 Kings 12:4','1-kings/12#v4'],
  'lade':['To load or burden. The younger counsellors give Rehoboam words about his father’s demands.','1 Kings 12:11','1-kings/12#v11'],
  'meal':['Ground grain or flour. The widow measures what she has left in a handful.','1 Kings 17:12','1-kings/17#v12'],
  'cruse':['A small vessel for liquid. The widow has oil in hers. Compare the water beside Elijah in 1 Kings 19:6.','1 Kings 17:12','1-kings/17#v12'],
  'dress':['Prepare for use, here by making food from the little flour and oil that remain.','1 Kings 17:12','1-kings/17#v12'],
  'halt':['Here, waver or hesitate. Elijah sets the choice of whom to follow before the people.','1 Kings 18:21','1-kings/18#v21'],
  'peradventure':['Perhaps. In this verse the suggestion belongs to Elijah’s mockery of Baal.','1 Kings 18:27','1-kings/18#v27'],
  'baken':['Baked. The cake on the coals and the water are ready when Elijah wakes.','1 Kings 19:6','1-kings/19#v6'],
  'at a venture':['Without picking the particular target. The bowman shoots, and the narrator tells us just where the arrow strikes.','1 Kings 22:34','1-kings/22#v34'],
  'harness':['Armour in this battle scene. The arrow reaches the king between its joints.','1 Kings 22:34','1-kings/22#v34'],
  'lattice':['An open framework of crossing strips. The king’s fall takes place in an upper room.','2 Kings 1:2','2-kings/1#v2'],
  'mantle':['An outer garment. Notice whose hands take it up on the two journeys across Jordan.','2 Kings 2:8','2-kings/2#v8'],
  'hither and thither':['To one side and the other. Follow the waters as a dry path opens through them.','2 Kings 2:8','2-kings/2#v8'],
  'smote':['Struck. Elijah strikes the water with his mantle.','2 Kings 2:8','2-kings/2#v8'],
  'rent':['As a verb, tore. The number of pieces shows what Elisha has done to his clothes.','2 Kings 2:12','2-kings/2#v12'],
  'naught':['Here, bad or unfit for use. The men of Jericho are describing the quality of the water.','2 Kings 2:19','2-kings/2#v19'],
  'rendered':['Gave or paid what was due. The king of Moab paid Israel in livestock.','2 Kings 3:4','2-kings/3#v4'],
  'chamber':['A room. Look at the furniture the woman proposes for the prophet’s visits.','2 Kings 4:10','2-kings/4#v10'],
  'thither':['To that place. The couple provide somewhere for Elisha to stay when he comes their way.','2 Kings 4:10','2-kings/4#v10'],
  'pottage':['Food cooked together in a pot, such as a stew. The danger here comes from one ingredient.','2 Kings 4:39','2-kings/4#v39'],
  'raiment':['Clothing. Count the changes of clothes that Naaman takes with him.','2 Kings 5:5','2-kings/5#v5'],
  'whence':['From where. Compare the question Elisha asks with the journey Gehazi has just made.','2 Kings 5:25','2-kings/5#v25'],
  'whither':['To what place. Gehazi claims he went nowhere.','2 Kings 5:25','2-kings/5#v25'],
  'felling':['Cutting down. The work stops when the iron falls into the water.','2 Kings 6:5','2-kings/6#v5'],
  'shekel':['A unit of weight used in reckoning value. What quantities of flour and barley will the same sum buy?','2 Kings 7:1','2-kings/7#v1'],
  'sojourn':['Live for a time away from home. The woman is told how long the famine will last.','2 Kings 8:1','2-kings/8#v1'],
  'tired':['Here, adorned or dressed. This verb describes what Jezebel did to her head before looking out of the window.','2 Kings 9:30','2-kings/9#v30'],
  'vestments':['Garments worn for a particular office or occasion. Jehu orders them for the worshippers of Baal.','2 Kings 10:22','2-kings/10#v22'],
  'breaches':['Broken or damaged places in a structure. The question about the money concerns repairs yet to be made.','2 Kings 12:6','2-kings/12#v6'],
  'several':['Separate or set apart. The king lives in a house apart while his son governs.','2 Kings 15:5','2-kings/15#v5'],
  'fashion':['The form or design of something. Ahaz sends a priest the details of an altar he has seen.','2 Kings 16:10','2-kings/16#v10'],
  'fenced city':['A fortified city. The writer puts a watchtower at the other end of the scale.','2 Kings 17:9','2-kings/17#v9'],
  'fat pasture':['Rich grazing land. The surrounding verses explain why the families have been seeking it.','1 Chronicles 4:40','1-chronicles/4#v40'],
  'birthright':['The rights of the firstborn. The writer distinguishes Reuben’s place in the family from the privilege given to Joseph’s sons.','1 Chronicles 5:1','1-chronicles/5#v1'],
  'genealogy':['A record of descent. Notice what the order of this particular record can tell you about rights in a family.','1 Chronicles 5:1','1-chronicles/5#v1'],
  'to wit':['Namely, or to be specific. The writer names the father whose household he has in view.','1 Chronicles 7:2','1-chronicles/7#v2'],
  'porter':['A keeper of an entrance. Look for the door entrusted to Zechariah.','1 Chronicles 9:21','1-chronicles/9#v21'],
  'charge':['A duty or responsibility entrusted to someone. One of the porters’ duties explains where they spent the night.','1 Chronicles 9:27','1-chronicles/9#v27'],
  'by tale':['By count. Those handling the vessels keep account of them in both directions.','1 Chronicles 9:28','1-chronicles/9#v28'],
  'tale':['In the expression “by tale”, a count. The objects being counted are the vessels used in worship.','1 Chronicles 9:28','1-chronicles/9#v28'],
  'armourbearer':['The attendant who carries a warrior’s armour. Saul asks his attendant to do something the man fears to do.','1 Chronicles 10:4','1-chronicles/10#v4'],
  'hold':['A place of defence or refuge. David is in the wilderness when the men of Gad join him.','1 Chronicles 12:8','1-chronicles/12#v8'],
  'roes':['Deer or gazelles. The writer borrows their speed on the mountains to describe the warriors.','1 Chronicles 12:8','1-chronicles/12#v8'],
  'double heart':['Divided loyalty. The description of the men of Zebulun concerns allegiance as well as skill in battle.','1 Chronicles 12:33','1-chronicles/12#v33'],
  'threshingfloor':['A place for separating grain from the stalks. The writer marks the point on the journey where the oxen stumbled.','1 Chronicles 13:9','1-chronicles/13#v9'],
  'psalteries':['Stringed instruments. In the procession they are named alongside harps and cymbals.','1 Chronicles 15:16','1-chronicles/15#v16'],
  'tarry':['Wait or remain for a time. David tells his messengers where to wait and when they may return.','1 Chronicles 19:5','1-chronicles/19#v5'],
  'wait on':['Attend to or assist. The verses that follow list the work that the Levites do in support of the priests.','1 Chronicles 23:28','1-chronicles/23#v28'],
  'by lot':['By casting lots. In this instance the writer mentions the two branches of the priestly family involved.','1 Chronicles 24:5','1-chronicles/24#v5'],
  'cunning':['Skilled. The singers have been instructed in the songs of the LORD.','1 Chronicles 25:7','1-chronicles/25#v7'],
  'fourscore':['Eighty. Each score is twenty. What is the whole number of trained singers?','1 Chronicles 25:7','1-chronicles/25#v7'],
  'ward':['Here, a division of people who take their turn in service. Notice the teachers and learners in the same arrangement.','1 Chronicles 25:8','1-chronicles/25#v8'],
  'scholar':['A pupil or learner. The musician learning from a teacher also takes part in the casting of lots.','1 Chronicles 25:8','1-chronicles/25#v8'],
  'course':['A division serving in its turn. Follow the change of personnel from month to month.','1 Chronicles 27:1','1-chronicles/27#v1'],
  'pattern':['A design to guide the builder. Look at the range of rooms included in what David gives Solomon.','1 Chronicles 28:11','1-chronicles/28#v11'],
  'sojourners':['People living for a time in a place. Even the king speaks as a temporary resident before God.','1 Chronicles 29:15','1-chronicles/29#v15'],
  'by course':['In an appointed turn. At the dedication of the house the priests present are serving together, regardless of their usual order.','2 Chronicles 5:11','2-chronicles/5#v11'],
  'scaffold':['A raised platform. There is room for Solomon both to stand and to kneel before the congregation.','2 Chronicles 6:13','2-chronicles/6#v13'],
  'supplication':['An earnest plea. Solomon calls it a cry as he asks the LORD to listen.','2 Chronicles 6:19','2-chronicles/6#v19'],
  'requiting':['Repaying someone for what he has done. The next phrase explains what comes back upon the wrongdoer.','2 Chronicles 6:23','2-chronicles/6#v23'],
  'put to the worse':['Defeated. In the next verse Solomon asks for the people to be brought back to their land.','2 Chronicles 6:24','2-chronicles/6#v24'],
  'maintain their cause':['Uphold their case. Notice who sends the army on its way in the preceding verse.','2 Chronicles 6:35','2-chronicles/6#v35'],
  'attent':['Attentive, ready to hear. Find the same word when the LORD answers Solomon in chapter 7.','2 Chronicles 6:40','2-chronicles/6#v40'],
  'fenced cities':['Fortified towns. The writer names three features of their defences.','2 Chronicles 8:5','2-chronicles/8#v5'],
  'nether':['Lower. Two places called Bethhoron are distinguished by their elevation.','2 Chronicles 8:5','2-chronicles/8#v5'],
  'in array':['In formation for battle. Both kings arrange their forces, though one army is twice the size of the other.','2 Chronicles 13:3','2-chronicles/13#v3'],
  'ambushments':['Forces lying in wait to attack. The writer credits the LORD with setting them and leaves their identity unstated.','2 Chronicles 20:22','2-chronicles/20#v22'],
  'spoil':['Goods taken after a battle. Notice how long Judah spends gathering what the defeated armies have left.','2 Chronicles 20:25','2-chronicles/20#v25'],
  'made obeisance':['Bowed in a gesture of respect or submission. Look at whose advice the king accepts next.','2 Chronicles 24:17','2-chronicles/24#v17'],
  'forbear':['Stop or desist. The king orders the prophet to stop speaking.','2 Chronicles 25:16','2-chronicles/25#v16'],
  'shod':['Put shoes on someone’s feet. Read the list of needs met before the captives were brought back to their brethren.','2 Chronicles 28:15','2-chronicles/28#v15'],
  'posts':['Messengers carrying letters. Follow them from city to city in verse 10.','2 Chronicles 30:6','2-chronicles/30#v6'],
  'was intreated':['Granted the plea. The next two verbs show how the LORD responded to the prisoner.','2 Chronicles 33:13','2-chronicles/33#v13'],
  'remedy':['A means of putting things right. Follow the account into the next verse to see what can no longer be averted.','2 Chronicles 36:16','2-chronicles/36#v16'],
  'proclamation':['A public announcement. Cyrus also has it put into writing.','2 Chronicles 36:22','2-chronicles/36#v22'],
  'chargers':['Large dishes or platters. These belong to the inventory of vessels that came out of the house of the LORD.','Ezra 1:9','ezra/1#v9'],
  'basons':['Basins or bowls. Take care to distinguish the kinds of metal when you read the numbers.','Ezra 1:10','ezra/1#v10'],
  'register':['A written record. The men seeking to serve as priests need an entry that establishes their descent.','Ezra 2:62','ezra/2#v62'],
  'tirshatha':['The title of a governor. Nehemiah 8:9 uses it of Nehemiah. Ezra gives the office here without a personal name.','Ezra 2:63','ezra/2#v63'],
  'ancient men':['Elderly men. Their memory of the first house makes them witnesses to both occasions.','Ezra 3:12','ezra/3#v12'],
  'syrian tongue':['Aramaic. The underlying text changes language in the next verse. Compare verses 7 and 8 in the language tab.','Ezra 4:7','ezra/4#v7'],
  'in this sort':['In this manner. The writer proceeds to give the contents of the letter.','Ezra 4:8','ezra/4#v8'],
  'endamage':['Cause loss or injury to something. The writers appeal to the king’s concern for his revenue.','Ezra 4:13','ezra/4#v13'],
  'sedition':['Rebellion against the governing power. The accusers direct the king to records of earlier disturbances.','Ezra 4:15','ezra/4#v15'],
  'house of the rolls':['A place where written records were kept. Compare the place searched with the place where the roll turns up.','Ezra 6:1','ezra/6#v1'],
  'decree':['An order issued by a ruler. Look for the earlier decree preserved in the record found during this search.','Ezra 6:1','ezra/6#v1'],
  'ready scribe':['A writer skilled in his work. Here the field in which Ezra is proficient is the law of Moses.','Ezra 7:6','ezra/7#v6'],
  'confiscation':['Taking property away by authority. Notice the other penalties named in the royal letter.','Ezra 7:26','ezra/7#v26'],
  'nethinims':['Temple servants. Ezra describes their appointment to help the Levites and tells us how many came with him.','Ezra 8:20','ezra/8#v20'],
  'furthered':['Helped or advanced the work of. The officers receive the king’s instructions and assist the people.','Ezra 8:36','ezra/8#v36'],
  'astonied':['Stunned or appalled. The length of time Ezra sits in this state is given in the following verse.','Ezra 9:3','ezra/9#v3'],
  'substance':['Possessions or property. The penalty threatens both a person’s goods and his place in the congregation.','Ezra 10:8','ezra/10#v8'],
  'stand without':['Stand outdoors. The crowd has been sitting in heavy rain.','Ezra 10:13','ezra/10#v13'],
  'affliction':['Trouble or suffering. The visitors from Judah describe the condition of those who remain in the province.','Nehemiah 1:3','nehemiah/1#v3'],
  'reproach':['Disgrace or shame. Hear the report of the broken wall before reading the appeal in Nehemiah 2.','Nehemiah 1:3','nehemiah/1#v3'],
  'rubbish':['The debris of ruined buildings. Sanballat makes sport of the thought of building with the stones left in these heaps.','Nehemiah 4:2','nehemiah/4#v2'],
  'a mind to work':['A willingness to work. The builders share it, and the writer credits it with the progress of the wall.','Nehemiah 4:6','nehemiah/4#v6'],
  'mortgaged':['Pledged as security for debt. Here families put fields, vineyards and houses at risk to get corn.','Nehemiah 5:3','nehemiah/5#v3'],
  'bondage':['A condition of servitude. Parents speak of sons and daughters they lack the means to redeem.','Nehemiah 5:5','nehemiah/5#v5'],
  'exact':['Demand or collect a payment. Notice the relationship between those who collect it and those who must pay.','Nehemiah 5:7','nehemiah/5#v7'],
  'usury':['Interest charged on a loan. Nehemiah confronts lenders who have been taking it from their own brethren.','Nehemiah 5:7','nehemiah/5#v7'],
  'breach':['A gap in the defences. The gaps in the wall have been closed, though the doors of the gates are still to be fitted.','Nehemiah 6:1','nehemiah/6#v1'],
  'pulpit':['A raised wooden platform here. Read the list of men standing beside Ezra and notice his position above the people.','Nehemiah 8:4','nehemiah/8#v4'],
  'distinctly':['Clearly. The reader can follow how the people hear the words and come to understand them.','Nehemiah 8:8','nehemiah/8#v8'],
  'sense':['Meaning. Follow the movement from reading the words aloud to understanding what was read.','Nehemiah 8:8','nehemiah/8#v8'],
  'booths':['Temporary shelters. The next verse lists branches which the people are to gather.','Nehemiah 8:14','nehemiah/8#v14'],
  'contended':['Took up a dispute. The governor calls the rulers to account for the neglect of the house of God.','Nehemiah 13:11','nehemiah/13#v11'],
  'chamberlains':['Officers in attendance upon the king. Seven men are named as the bearers of one command.','Esther 1:10','esther/1#v10'],
  'published':['Made known publicly. Consider the size of the empire to which this household dispute is announced.','Esther 1:20','esther/1#v20'],
  'pur':['A lot. The verse itself explains the word and tells us how a month was chosen.','Esther 3:7','esther/3#v7'],
  'perplexed':['Bewildered. The city is left in confusion while Haman sits down to drink with the king.','Esther 3:15','esther/3#v15'],
  'sceptre':['A rod signifying royal authority. Here extending it allows an uninvited visitor to live.','Esther 4:11','esther/4#v11'],
  'enlargement':['Relief or release from distress. The next word, deliverance, helps explain what Mordecai expects for his people.','Esther 4:14','esther/4#v14'],
  'petition':['A plea or request. Listen for both words when the king offers to grant what Esther asks.','Esther 5:6','esther/5#v6'],
  'pacified':['Calmed or appeased. The king’s anger has subsided, though the threat to the Jews still stands.','Esther 7:10','esther/7#v10'],
  'adversary':['An opponent or enemy. Esther names the man who sits with them at the banquet.','Esther 7:6','esther/7#v6'],
  'besought':['Pleaded earnestly with. The queen falls at the king’s feet and makes her appeal with tears.','Esther 8:3','esther/8#v3'],
  'nigh':['Near. The letter goes to those close at hand and also to those far away.','Esther 9:20','esther/9#v20'],
  'purim':['The name given to the annual days of remembrance. Esther traces it to Pur, the lot cast against the Jews.','Esther 9:26','esther/9#v26'],
  'tribute':['A levy imposed by a ruler. The king’s demand extends even to the isles of the sea.','Esther 10:1','esther/10#v1'],
  'wealth':['Welfare or well-being here. Read it alongside the description of Mordecai speaking peace to his people.','Esther 10:3','esther/10#v3'],
  'eschewed':['Turned away from or shunned. The first description of Job ends with what he did about evil.','Job 1:1','job/1#v1'],
  'hedge':['A boundary that keeps intruders out. Satan pictures protection around Job, his house and his possessions.','Job 1:10','job/1#v10'],
  'potsherd':['A piece of broken pottery. Job uses the fragment to scrape his skin.','Job 2:8','job/2#v8'],
  'integrity':['Wholeness of character. Observe what Job still holds fast after his possessions and children are gone.','Job 2:3','job/2#v3'],
  'bray':['The cry of an ass. Job asks whether an animal with grass in front of it has reason to cry.','Job 6:5','job/6#v5'],
  'hireling':['A worker engaged for wages. Watch how eagerly he waits for the end of the day.','Job 7:2','job/7#v2'],
  'daysman':['An arbiter between two parties. Job longs for someone able to lay a hand on both of them.','Job 9:33','job/9#v33'],
  'maintain':['Here, to defend or argue one’s case. Read the word beside Job’s desire for a hearing.','Job 13:15','job/13#v15'],
  'miserable comforters':['People whose efforts to console leave the sufferer in greater distress. Try Job’s experiment of exchanging places.','Job 16:2','job/16#v2'],
  'sackcloth':['Coarse cloth worn in mourning. Job pictures it sewn against his skin.','Job 16:15','job/16#v15'],
  'extinct':['Gone out, like a light. Job uses the word of his days as he speaks about the grave.','Job 17:1','job/17#v1'],
  'byword':['Someone whose name has become a saying on other lips, here a term of contempt.','Job 17:6','job/17#v6'],
  'corruption':['Here, bodily decay. Job speaks to it as though it belonged to his family.','Job 17:14','job/17#v14'],
  'redeemer':['One who acts to recover or vindicate another. Listen to Job’s confidence that someone will stand for him.','Job 19:25','job/19#v25'],
  'reins':['Literally the kidneys, also used of a person’s innermost feelings. Job describes what is happening within him.','Job 19:27','job/19#v27'],
  'pledge':['Something held as security for a debt. Eliphaz accuses Job of taking it without cause.','Job 22:6','job/22#v6'],
  'withholden':['Held back. Here Eliphaz claims Job kept bread from the hungry. Weigh his accusation beside Job 31:16–20.','Job 22:7','job/22#v7'],
  'morsel':['A small portion of food. Job asks who else had a place at his table.','Job 31:17','job/31#v17'],
  'fleece':['Wool from a sheep. A poor neighbour’s warmth is the test of how Job used what he owned.','Job 31:20','job/31#v20'],
  'cockle':['In this field, a weed among the grain. Job imagines a crop of weeds in place of barley.','Job 31:40','job/31#v40'],
  'durst':['Dared. Elihu explains why he held his opinion back while the older men spoke.','Job 32:6','job/32#v6'],
  'gird up':['Gather and secure loose clothing in readiness for effort. Here Job is called to prepare himself to answer.','Job 38:3','job/38#v3'],
  'dayspring':['Daybreak. The question pictures the dawn as someone who knows where to go.','Job 38:12','job/38#v12'],
  'pleiades':['A cluster of stars. The question sets the Pleiades beside the bands of Orion.','Job 38:31','job/38#v31'],
  'eyelids of the morning':['A picture of the light appearing at dawn. Listen for what that image suggests about the eyes of leviathan.','Job 41:18','job/41#v18'],
  'froward':['Perverse or stubborn. Eliphaz describes a plan that comes to an abrupt end.','Job 5:13','job/5#v13'],
  'leasing':['Falsehood. Read the expression beside the love of vanity in the same question.','Psalm 4:2','psalms/4#v2'],
  'water my couch':['The singer pictures his tears soaking his bed. Listen for the length of time he has been grieving.','Psalm 6:6','psalms/6#v6'],
  'sucklings':['Infants still nursing. The psalm asks us to hear strength coming from their mouths.','Psalm 8:2','psalms/8#v2'],
  'requite':['To repay or make a return. The speaker brings the wrong before God and asks whose hand will deal with it.','Psalm 10:14','psalms/10#v14'],
  'lines':['Measuring cords marking the boundaries of a portion of land. Read the next phrase about a heritage.','Psalm 16:6','psalms/16#v6'],
  'presumptuous':['Wilful or defiant. Compare the faults the singer cannot discern in the verse before.','Psalm 19:13','psalms/19#v13'],
  'out of joint':['Dislocated. The image of bones pulled apart follows a picture of being poured out like water.','Psalm 22:14','psalms/22#v14'],
  'pavilion':['A shelter or tent. The next image places the singer out of reach upon a rock.','Psalm 27:5','psalms/27#v5'],
  'moisture':['The singer pictures his strength drying up like the ground in a summer drought.','Psalm 32:4','psalms/32#v4'],
  'lightened':['Made bright. Follow the eyes of the people in this line and see what happens to their faces.','Psalm 34:5','psalms/34#v5'],
  'fret':['To become agitated or vexed. The next clause names envy as a related danger.','Psalm 37:1','psalms/37#v1'],
  'handbreadth':['The breadth of a hand. Try measuring a lifetime against that small span.','Psalm 39:5','psalms/39#v5'],
  'disquieted':['Troubled or restless. Hear the singer putting a question to his own soul.','Psalm 42:5','psalms/42#v5'],
  'waterspouts':['Here the noise of rushing water belongs with the waves and billows breaking over the speaker.','Psalm 42:7','psalms/42#v7'],
  'in sunder':['Apart, in pieces. The spear is broken along with the bow when war ceases.','Psalm 46:9','psalms/46#v9'],
  'hyssop':['A plant used in rites of cleansing. Compare the sprinkling in Numbers 19:18 with the petition here.','Psalm 51:7','psalms/51#v7'],
  'bottle':['A container. In this prayer even the tears of a wanderer are worth keeping and recording.','Psalm 56:8','psalms/56#v8'],
  'calamities':['Disasters or grievous troubles. Notice how long the singer seeks shelter beneath the wings.','Psalm 57:1','psalms/57#v1'],
  'strong tower':['A fortified place of safety. The singer recalls where he found protection when an enemy threatened.','Psalm 61:3','psalms/61#v3'],
  'solitary':['A person living alone. Read the phrase beside the household God provides.','Psalm 68:6','psalms/68#v6'],
  'precious':['Of great value. Whose blood matters to the king in this prayer?','Psalm 72:14','psalms/72#v14'],
  'envious':['Resentful at the prosperity of another. Watch what the singer sees and what he assumes about those he sees.','Psalm 73:3','psalms/73#v3'],
  'carved work':['The ornament cut into the sanctuary. The axes and hammers tell us what is happening to it.','Psalm 74:6','psalms/74#v6'],
  'dark sayings':['Words whose meaning needs searching out. The speaker will draw them from a history already told to the children.','Psalm 78:2','psalms/78#v2'],
  'boar':['A wild pig. The breached wall has left the vine open to destruction.','Psalm 80:13','psalms/80#v13'],
  'accept the persons':['To show partiality in judgment. See whose interests suffer when the wicked receive favour.','Psalm 82:2','psalms/82#v2'],
  'swallow':['A bird. The nest and the young tell you which sense of the word belongs here.','Psalm 84:3','psalms/84#v3'],
  'threescore':['Sixty. A score is twenty. The first length of life named here adds ten more years.','Psalm 90:10','psalms/90#v10'],
  'cedar':['A great tree associated here with Lebanon. Contrast its growth with the short life of the grass earlier in this psalm.','Psalm 92:12','psalms/92#v12'],
  'floods':['Here the waters join the music of creation. Read the line about the sea just before this invitation to clap.','Psalm 98:8','psalms/98#v8'],
  'pasture':['Grazing land. The image of sheep in a field gives a reason for the people to come before their Maker.','Psalm 100:3','psalms/100#v3'],
  'frame':['What we are made of. The next clause names the dust God remembers.','Psalm 103:14','psalms/103#v14'],
  'conies':['Rock-dwelling animals. Notice the different places of refuge provided for them and the wild goats.','Psalm 104:18','psalms/104#v18'],
  'stagger':['To lurch about unsteadily. Read the previous verse for the motion of the ship beneath these sailors.','Psalm 107:27','psalms/107#v27'],
  'gat hold':['Took hold. In this line the pains of hell seize the speaker.','Psalm 116:3','psalms/116#v3'],
  'bottle in the smoke':['Picture a leather container exposed to smoke and drying heat. What does the speaker still remember in that condition?','Psalm 119:83','psalms/119#v83'],
  'lamp':['A light for the feet. Read both halves of the line to see what guides the walker.','Psalm 119:105','psalms/119#v105'],
  'slumber':['To doze. Compare the traveller’s unsteady foot with the keeper’s unbroken watch.','Psalm 121:3','psalms/121#v3'],
  'bread of sorrows':['Food earned with anxious labour. Listen to the contrast between the long working day and the gift of sleep.','Psalm 127:2','psalms/127#v2'],
  'mark':['Here, to take account of wrongdoing. The singer asks who could stand under such scrutiny.','Psalm 130:3','psalms/130#v3'],
  'skirts':['The lower edges of a garment. Follow the oil from the head down the beard to the clothing.','Psalm 133:2','psalms/133#v2'],
  'forget her cunning':['Lose her skill. The right hand is at stake when a singer remembers the harps hung up beside the rivers.','Psalm 137:5','psalms/137#v5'],
  'curiously wrought':['Fashioned with intricate skill. The line describes the making of a body hidden from human sight.','Psalm 139:15','psalms/139#v15'],
  'watch':['A guard. The singer asks God to guard a door, then names what might pass through it.','Psalm 141:3','psalms/141#v3'],
  'wait':['Look expectantly to someone. Here all eyes turn to the giver of food.','Psalm 145:15','psalms/145#v15'],
  'cymbals':['Percussion instruments sounded in praise. Notice the two descriptions of their sound.','Psalm 150:5','psalms/150#v5'],
  'scornful':['People who mock or treat others with contempt. Watch how close the walker comes to taking a seat with them.','Psalm 1:1','psalms/1#v1'],
  'meditate':['To turn something over in the mind. The singer measures the practice in days and nights.','Psalm 1:2','psalms/1#v2'],
  'chaff':['The light husks left after grain is threshed. Wind can carry them away while the heavier grain remains.','Psalm 1:4','psalms/1#v4'],
  'heathen':['Here the nations. The next line pairs them with the people making plans against the Lord and his anointed.','Psalm 2:1','psalms/2#v1'],
  'selah':['A recurring direction in the Psalms. Its precise use is uncertain. Try pausing to hear the change of voice that follows here.','Psalm 3:2','psalms/3#v2'],
  'portion':['A share allotted to someone. Here the singer names the Lord himself as what he has received.','Psalm 16:5','psalms/16#v5'],
  'goodly':['Pleasing or desirable. Look at the land and the language of inheritance around this word.','Psalm 16:6','psalms/16#v6'],
  'buckler':['A shield. The singer gathers several images of protection around this one.','Psalm 18:2','psalms/18#v2'],
  'firmament':['The expanse of the sky, paired here with the heavens.','Psalm 19:1','psalms/19#v1'],
  'still waters':['Waters beside which a flock can rest. Read the phrase with the shepherd’s first action in the verse.','Psalm 23:2','psalms/23#v2'],
  'paths of righteousness':['Right ways in which the shepherd leads. The end of the line gives the reason for his care.','Psalm 23:3','psalms/23#v3'],
  'shadow of death':['A picture of deep darkness and danger. The walker speaks directly to the shepherd here.','Psalm 23:4','psalms/23#v4'],
  'anointest':['You put oil on someone. Look for the other signs of a guest being welcomed at this table.','Psalm 23:5','psalms/23#v5'],
  'miry clay':['Sticky mud in which feet can sink or slip. Compare the footing offered by the rock.','Psalm 40:2','psalms/40#v2'],
  'hart':['A male deer. Its urgent search for water gives the prayer its first picture of desire.','Psalm 42:1','psalms/42#v1'],
  'refuge':['A place of safety or someone in whom protection is found.','Psalm 46:1','psalms/46#v1'],
  'tender mercies':['Deep compassions. The speaker appeals to the abundance of these when asking for sins to be blotted out.','Psalm 51:1','psalms/51#v1'],
  'mire':['Deep mud. Notice the loss of a place to put a foot down firmly.','Psalm 69:2','psalms/69#v2'],
  'courts':['Enclosed open spaces in the sanctuary. The surrounding lines tell you why a worshipper longs to be there.','Psalm 84:2','psalms/84#v2'],
  'plenteous':['Abundant. Here the word tells us how freely mercy is available to those who call.','Psalm 86:5','psalms/86#v5'],
  'fowler':['A person who catches birds. Look for the device used to do it in the same line.','Psalm 91:3','psalms/91#v3'],
  'snare':['A trap. Something laid to catch a bird becomes a picture of danger for the person addressed.','Psalm 91:3','psalms/91#v3'],
  'noisome':['Harmful or destructive. In this line the danger comes from disease.','Psalm 91:3','psalms/91#v3'],
  'pestilence':['A deadly disease affecting many people.','Psalm 91:3','psalms/91#v3'],
  'pilgrimage':['A stay away from home or a journey as a stranger. The traveller carries the statutes in song.','Psalm 119:54','psalms/119#v54'],
  'ordinances':['Decisions or rules put in place by an authority. Here even the created order serves the one who gives them.','Psalm 119:91','psalms/119#v91'],
  'dross':['Waste separated from metal as it is refined. The image concerns what gets put away.','Psalm 119:119','psalms/119#v119'],
  'surety':['Someone who stands as a guarantee for another. The speaker needs protection against powerful oppressors.','Psalm 119:122','psalms/119#v122'],
  'prevented':['Here, came before. The speaker was already calling for help before dawn. Other passages can use the verb for meeting someone on the way.','Psalm 119:147','psalms/119#v147'],
  'sheaves':['Bundles of cut stalks gathered at harvest. Compare what the worker carries out and brings home.','Psalm 126:6','psalms/126#v6'],
  'quiver':['A case used to carry arrows. Read the preceding comparison before deciding who fills it.','Psalm 127:5','psalms/127#v5'],
  'furrows':['Long grooves made by a plough. The singer transfers the marks of a worked field to an injured back.','Psalm 129:3','psalms/129#v3'],
  'weaned':['No longer nursing. Look at where the child can still find rest.','Psalm 131:2','psalms/131#v2'],
  'rase':['Tear down. The words about the foundation show how far the speakers wish the destruction to go.','Psalm 137:7','psalms/137#v7'],
  'compassest':['You surround or take in the whole course of something. Here both travelling and resting are known.','Psalm 139:3','psalms/139#v3'],
  'gins':['Traps. Notice the other devices concealed beside the traveller’s road.','Psalm 140:5','psalms/140#v5'],
  'dainties':['Choice things to eat. The worry is what sharing a table might draw the guest into.','Psalm 141:4','psalms/141#v4'],
  'reprove':['To point out a fault. In this line the speaker welcomes honest correction as a kindness.','Psalm 141:5','psalms/141#v5'],
  'comely':['Fitting or becoming. The singer gives this as a reason to offer praise.','Psalm 147:1','psalms/147#v1'],
  'telleth':['Here, counts. The verse goes on to speak of naming every star.','Psalm 147:4','psalms/147#v4'],
  'hoarfrost':['A white coating of ice crystals. Consider how it looks scattered on the ground beside the comparison with ashes.','Psalm 147:16','psalms/147#v16'],
  'psaltery':['A stringed instrument. The singer names it alongside the harp. Its precise shape is difficult to recover from these words.','Psalm 150:3','psalms/150#v3'],
  'timbrel':['A small hand drum. Here it accompanies movement as well as sound.','Psalm 150:4','psalms/150#v4'],
  'instruction':['Teaching that trains a person to recognise a wise course and accept correction.','Proverbs 1:2','proverbs/1#v2'],
  'simple':['Inexperienced and open to influence. Here the learner has something to gain by listening.','Proverbs 1:4','proverbs/1#v4'],
  'entice':['To draw someone in with an attractive offer. Listen for the promises that follow.','Proverbs 1:10','proverbs/1#v10'],
  'reproof':['A correction that exposes a fault. Wisdom is asking the listeners to turn when they hear it.','Proverbs 1:23','proverbs/1#v23'],
  'sluggard':['A person who habitually puts off work. Notice what the little teacher does without being asked.','Proverbs 6:6','proverbs/6#v6'],
  'void of understanding':['Lacking the judgment needed to recognise where a choice may lead.','Proverbs 7:7','proverbs/7#v7'],
  'scorner':['A person who treats correction with contempt. Consider what happens to the person offering it.','Proverbs 9:7','proverbs/9#v7'],
  'slack':['Negligent or idle. The hand in the other half of the line gives a contrast.','Proverbs 10:4','proverbs/10#v4'],
  'diligent':['Steady and attentive in work.','Proverbs 10:4','proverbs/10#v4'],
  'balance':['An instrument for weighing. A trader can compare goods on one side with a known weight on the other.','Proverbs 11:1','proverbs/11#v1'],
  'false balance':['Scales that give an untrue measure. The buyer might have no way to see the deception.','Proverbs 11:1','proverbs/11#v1'],
  'just weight':['An honest standard against which to weigh goods. The proverb asks how the Lord regards it.','Proverbs 11:1','proverbs/11#v1'],
  'talebearer':['Someone who carries other people’s secrets from one hearer to another.','Proverbs 11:13','proverbs/11#v13'],
  'prudent':['Able to judge the likely consequences of acting. Notice the different ways two people respond to an insult.','Proverbs 12:16','proverbs/12#v16'],
  'slothful':['Slow to undertake the work that needs doing. Look at who ends up deciding how that person spends the day.','Proverbs 12:24','proverbs/12#v24'],
  'grievous':['Hurtful or harsh. In this answer the words make anger worse.','Proverbs 15:1','proverbs/15#v1'],
  'wholesome':['Bringing health or healing. Compare the tree with the damage described in the next half of the verse.','Proverbs 15:4','proverbs/15#v4'],
  'strife':['A quarrel. Look at what the angry person does to keep it going.','Proverbs 15:18','proverbs/15#v18'],
  'weights':['Standard measures carried in a bag and used when buying and selling.','Proverbs 16:11','proverbs/16#v11'],
  'haughty':['Proud or looking down on others. Here an elevated view of oneself comes just before a fall.','Proverbs 16:18','proverbs/16#v18'],
  'contention':['A dispute. Think of how hard it is to stop a flow of water once a gap has opened.','Proverbs 17:14','proverbs/17#v14'],
  'brawling':['Quarrelsome. Picture the lengths to which someone might go for a quiet place to live.','Proverbs 21:9','proverbs/21#v9'],
  'landmark':['A marker of the boundary of a piece of land. Moving it can take land from a neighbour.','Proverbs 22:28','proverbs/22#v28'],
  'fitly':['In a way suited to the occasion. Look at how the setting contributes to the effect of the gold.','Proverbs 25:11','proverbs/25#v11'],
  'maul':['A heavy striking weapon. Three weapons give a picture of the harm a false witness can do.','Proverbs 25:18','proverbs/25#v18'],
  'bridle':['Equipment used to control the movement of an animal, fitted around its head and mouth.','Proverbs 26:3','proverbs/26#v3'],
  'conceit':['Here, a person’s own estimation. The risk is that the speaker will take himself to be wise.','Proverbs 26:5','proverbs/26#v5'],
  'virtuous':['Here, a description of worth and strength of character. Watch the decisions and labour the poem goes on to praise.','Proverbs 31:10','proverbs/31#v10'],
  'distaff':['A stick that holds fibres ready to be drawn out for spinning. Notice the second implement in the verse.','Proverbs 31:19','proverbs/31#v19'],
  'preacher':['The title given here to the teacher whose search the book records. Compare what he does with his words at the close of the book.','Ecclesiastes 1:1','ecclesiastes/1#v1'],
  'vanity':['Here a word for what proves elusive or futile. Picture breath or vapour and ask what a worker can keep.','Ecclesiastes 1:2','ecclesiastes/1#v2'],
  'vanities':['The plural intensifies the repeated verdict. Listen for the same declaration in the last chapter.','Ecclesiastes 1:2','ecclesiastes/1#v2'],
  'profit':['What is left to show for the effort, a gain that can outlast the work itself.','Ecclesiastes 1:3','ecclesiastes/1#v3'],
  'labour':['Toil or work. The verse asks what remains to the person who does it.','Ecclesiastes 1:3','ecclesiastes/1#v3'],
  'under the sun':['The familiar setting for the Preacher’s inquiry into what people experience in this world.','Ecclesiastes 1:3','ecclesiastes/1#v3'],
  'travail':['A demanding occupation, here the trouble of searching out human affairs.','Ecclesiastes 1:13','ecclesiastes/1#v13'],
  'vexation':['Distress or frustration. It follows the attempt to take account of all the works done under the sun.','Ecclesiastes 1:14','ecclesiastes/1#v14'],
  'folly':['A lack of wisdom in thought or conduct. Here even the attempt to understand it brings trouble.','Ecclesiastes 1:17','ecclesiastes/1#v17'],
  'mirth':['Gladness or merriment. In this experiment the speaker tries pleasure to see what it can accomplish.','Ecclesiastes 2:1','ecclesiastes/2#v1'],
  'admonished':['Warned or corrected. The old king’s difficulty is his refusal to receive advice.','Ecclesiastes 4:13','ecclesiastes/4#v13'],
  'upright':['Straight or morally right. The Preacher sets this against the many things people have devised.','Ecclesiastes 7:29','ecclesiastes/7#v29'],
  'discharge':['Release from service. Death is pictured as a war from which no one can obtain leave.','Ecclesiastes 8:8','ecclesiastes/8#v8'],
  'device':['A plan or purpose. Notice its place between work and knowledge.','Ecclesiastes 9:10','ecclesiastes/9#v10'],
  'savour':['Here a smell. A little corruption changes what comes from a whole preparation of perfume.','Ecclesiastes 10:1','ecclesiastes/10#v1'],
  'whet':['Sharpen an edge. The worker who leaves the iron blunt must put more strength into the task.','Ecclesiastes 10:10','ecclesiastes/10#v10'],
  'grinders':['Workers who grind grain. A familiar reading of this picture of old age sees a likeness to teeth.','Ecclesiastes 12:3','ecclesiastes/12#v3'],
  'pitcher':['A vessel for drawing or carrying water. The vessel breaks just where water might have been drawn.','Ecclesiastes 12:6','ecclesiastes/12#v6'],
  'goads':['Pointed sticks used to urge animals along. The teacher compares their effect to the action of wise words.','Ecclesiastes 12:11','ecclesiastes/12#v11'],
  'spikenard':['An aromatic substance used in perfume. Its scent reaches the company at the table.','Song of Solomon 1:12','song-of-solomon/1#v12'],
  'myrrh':['A fragrant resin. Here it is gathered into a small bundle and kept close.','Song of Solomon 1:13','song-of-solomon/1#v13'],
  'hinds':['Female deer. The daughters hear an appeal made by the animals of the field.','Song of Solomon 2:7','song-of-solomon/2#v7'],
  'turtle':['Here a turtledove. Listen for the voice of a bird among the signs that winter has passed.','Song of Solomon 2:12','song-of-solomon/2#v12'],
  'clefts':['Cracks or openings. A dove can be safely out of sight in the face of the rock.','Song of Solomon 2:14','song-of-solomon/2#v14'],
  'frankincense':['A fragrant resin used in incense. Someone recognises the perfume while still asking who is approaching.','Song of Solomon 3:6','song-of-solomon/3#v6'],
  'espousals':['The wedding or marriage. The king’s mother crowns him on this occasion.','Song of Solomon 3:11','song-of-solomon/3#v11'],
  'locks':['Here strands of hair. The speaker moves from the eyes to the hair framing them.','Song of Solomon 4:1','song-of-solomon/4#v1'],
  'armoury':['A place for keeping weapons or armour. The tower in the comparison carries many shields.','Song of Solomon 4:4','song-of-solomon/4#v4'],
  'bucklers':['Shields. The poet repeats the idea in the description of the mighty men.','Song of Solomon 4:4','song-of-solomon/4#v4'],
  'inclosed':['Enclosed or fenced in. Hear how the shut spring and sealed fountain develop the picture.','Song of Solomon 4:12','song-of-solomon/4#v12'],
  'calamus':['An aromatic reed, named alongside cinnamon in the garden.','Song of Solomon 4:14','song-of-solomon/4#v14'],
  'ruddy':['Having a reddish or rosy colour. Here the description begins an answer to the daughters.','Song of Solomon 5:10','song-of-solomon/5#v10'],
  'beryl':['A precious stone. The speaker imagines it set in rings of gold.','Song of Solomon 5:14','song-of-solomon/5#v14'],
  'banners':['Standards carried by an army. The sight overwhelms the person speaking.','Song of Solomon 6:4','song-of-solomon/6#v4'],
  'wanteth':['Lacks or is short of something. Here the goblet has a plentiful supply.','Song of Solomon 7:2','song-of-solomon/7#v2'],
  'contemned':['Treated with scorn. Consider what reception an offer to buy love would meet.','Song of Solomon 8:7','song-of-solomon/8#v7'],
  'crib':['A feeding trough. The donkey knows where its master feeds it. What does Israel fail to recognise?','Isaiah 1:3','isaiah/1#v3'],
  'plowshares':['The cutting blades of ploughs. Metal once used for swords will turn the soil.','Isaiah 2:4','isaiah/2#v4'],
  'covert':['A shelter. Shade answers the heat of the day and cover keeps out the storm.','Isaiah 4:6','isaiah/4#v6'],
  'winepress':['A place for pressing the juice from grapes. The owner has prepared it before he sees the quality of the fruit.','Isaiah 5:2','isaiah/5#v2'],
  'briers':['Prickly bushes. They take over ground once occupied by a thousand valuable vines.','Isaiah 7:23','isaiah/7#v23'],
  'zeal':['An eager determination to act. The last line tells us whose determination will establish the kingdom.','Isaiah 9:7','isaiah/9#v7'],
  'ensign':['A banner or signal around which people gather. Look for the people drawn to the root of Jesse.','Isaiah 11:10','isaiah/11#v10'],
  'vintage':['The grape harvest. Listen for the sound that used to accompany the work of treading grapes.','Isaiah 16:10','isaiah/16#v10'],
  'gleaning grapes':['Grapes left to gather after the harvest. The next picture lets us count the few olives still on a branch.','Isaiah 17:6','isaiah/17#v6'],
  'pruning hooks':['Curved blades for cutting back growth. Notice how close the grapes are to harvest when the cutting begins.','Isaiah 18:5','isaiah/18#v5'],
  'sepulchre':['A tomb. The questions concern a man cutting a burial place for himself high in the rock.','Isaiah 22:16','isaiah/22#v16'],
  'mart':['A market or centre of trade. Follow the harvest of a river out to sea.','Isaiah 23:3','isaiah/23#v3'],
  'tabrets':['Small drums played by hand. Their sound dies away along with the music of the harp.','Isaiah 24:8','isaiah/24#v8'],
  'vail':['An older spelling of veil. The covering in the first half of the verse stretches over every nation.','Isaiah 25:7','isaiah/25#v7'],
  'plummet':['A weight on a line used to check whether a wall stands straight. Here righteousness supplies the test.','Isaiah 28:17','isaiah/28#v17'],
  'sherd':['A piece of broken pottery. Even a fragment could be useful for carrying a hot coal if it were large enough.','Isaiah 30:14','isaiah/30#v14'],
  'holpen':['Helped. The person receiving help falls alongside the one giving it.','Isaiah 31:3','isaiah/31#v3'],
  'churl':['Here a stingy person. The flattering description that follows will no longer pass for the truth.','Isaiah 32:5','isaiah/32#v5'],
  'galley':['A ship driven by oars. The rivers in this picture are broad, yet no such vessel passes through.','Isaiah 33:21','isaiah/33#v21'],
  'conduit':['A channel for carrying water. This one by the upper pool gives us the spot where the Assyrian spokesman stands.','Isaiah 36:2','isaiah/36#v2'],
  'remnant':['The people who remain. The king asks Isaiah to pray for those who have survived.','Isaiah 37:4','isaiah/37#v4'],
  'plaister':['A dressing laid on a sore. Here the prophet calls for a lump of figs to be laid on the boil.','Isaiah 38:21','isaiah/38#v21'],
  'span':['The distance from thumb to little finger on an outstretched hand. Imagine measuring heaven that way.','Isaiah 40:12','isaiah/40#v12'],
  'planes':['Tools that shave wood smooth. The carpenter uses them as he shapes a human figure.','Isaiah 44:13','isaiah/44#v13'],
  'borne':['Carried. The second half of the line repeats the thought and takes it back to the womb.','Isaiah 46:3','isaiah/46#v3'],
  'furnace':['A place of intense heat used in refining metal. The last words name the heat Israel has known.','Isaiah 48:10','isaiah/48#v10'],
  'flint':['A very hard stone. The speaker sets his face like flint because he is sure of the Lord’s help.','Isaiah 50:7','isaiah/50#v7'],
  'tidings':['News. Listen for the message about the reign of God that reaches Zion.','Isaiah 52:7','isaiah/52#v7'],
  'intercession':['Pleading on someone else’s behalf. The servant speaks up for the very people among whom he was numbered.','Isaiah 53:12','isaiah/53#v12'],
  'stakes':['Pegs driven into the ground to secure a tent. Longer cords call for stronger pegs.','Isaiah 54:2','isaiah/54#v2'],
  'dumb dogs':['Dogs unable to bark. The comparison asks what warning these watchmen could give.','Isaiah 56:10','isaiah/56#v10'],
  'contrite':['Deeply sorry for wrongdoing. The high and holy One draws close to revive such a heart.','Isaiah 57:15','isaiah/57#v15'],
  'dromedaries':['Camels with one hump. The travellers bring gold and incense and have praise to offer as well.','Isaiah 60:6','isaiah/60#v6'],
  'diadem':['A royal crown. Notice whose hand holds it in both halves of the verse.','Isaiah 62:3','isaiah/62#v3'],
  'winefat':['A vat in which grapes are trodden. The colour of the traveller’s clothing brings this work to mind.','Isaiah 63:2','isaiah/63#v2'],
  'footstool':['A low support for resting the feet. Consider the size of a house beside a throne with the earth for its footstool.','Isaiah 66:1','isaiah/66#v1'],
  'seething':['Boiling. Picture a pot in violent motion and notice which way it faces.','Jeremiah 1:13','jeremiah/1#v13'],
  'cisterns':['Tanks cut out to store water. A crack leaves the owner with neither a spring nor a supply kept for later.','Jeremiah 2:13','jeremiah/2#v13'],
  'backsliding':['Turning away from a former allegiance. Here the word describes Israel’s desertion of the LORD.','Jeremiah 3:6','jeremiah/3#v6'],
  'fallow ground':['Uncultivated ground. It must be broken up before a fresh sowing.','Jeremiah 4:3','jeremiah/4#v3'],
  'standard':['Here a signal raised for people to see from a distance. Follow the direction of the warning.','Jeremiah 4:6','jeremiah/4#v6'],
  'harvest':['Here the crop gathered for food. The invader will eat what a family expected to feed its children.','Jeremiah 5:17','jeremiah/5#v17'],
  'sign of fire':['A visible warning sent over a distance. The alarm can also be heard in the trumpet at Tekoa.','Jeremiah 6:1','jeremiah/6#v1'],
  'den of robbers':['A place where robbers take shelter. Read the question with the actions people think they can get away with in verses 9 and 10.','Jeremiah 7:11','jeremiah/7#v11'],
  'balm':['A substance used to soothe or heal. The question about a physician follows the question about a remedy.','Jeremiah 8:22','jeremiah/8#v22'],
  'habitation':['A dwelling or place to live. The prophet pictures deceit as something surrounding the person at home.','Jeremiah 9:6','jeremiah/9#v6'],
  'cords':['Ropes. A tent with broken cords needs someone to stretch it out again.','Jeremiah 10:20','jeremiah/10#v20'],
  'girdle':['Here a band of linen worn about the waist. Its closeness to the wearer will matter in the explanation.','Jeremiah 13:1','jeremiah/13#v1'],
  'dearth':['A severe shortage. Listen for the empty vessels in this account of drought.','Jeremiah 14:1','jeremiah/14#v1'],
  'marred':['Spoiled or damaged. The potter can still work the clay into another vessel.','Jeremiah 18:4','jeremiah/18#v4'],
  'in the stocks':['Held in a device that restrains a prisoner. Pashur has Jeremiah confined at a gate.','Jeremiah 20:2','jeremiah/20#v2'],
  'without wages':['Without paying someone for work. The cost of the fine house falls on the neighbour whose labour goes unpaid.','Jeremiah 22:13','jeremiah/22#v13'],
  'naughty figs':['Figs so bad they cannot be eaten. Here the adjective describes the condition of the fruit.','Jeremiah 24:2','jeremiah/24#v2'],
  'yokes':['Frames laid across the neck. The prophet carries a visible sign of being made to serve another.','Jeremiah 27:2','jeremiah/27#v2'],
  'bullock':['A young bull. Here the animal is unfamiliar with the weight and discipline of a yoke.','Jeremiah 31:18','jeremiah/31#v18'],
  'husbandmen':['Farmers or people who work the soil. They share the land with those who tend flocks.','Jeremiah 31:24','jeremiah/31#v24'],
  'subscribed':['Signed a written record. The purchase also takes place in front of witnesses.','Jeremiah 32:10','jeremiah/32#v10'],
  'evidence of the purchase':['A written record of the sale. Notice the distinction between the sealed and open forms.','Jeremiah 32:11','jeremiah/32#v11'],
  'earthen vessel':['A container made from clay. Baruch is to keep the records in it for a long time.','Jeremiah 32:14','jeremiah/32#v14'],
  'roll':['A scroll. Jeremiah is to gather many years of spoken words in a written record.','Jeremiah 36:2','jeremiah/36#v2'],
  'winterhouse':['The king’s quarters for cold weather. The fire burning nearby soon becomes part of the story.','Jeremiah 36:22','jeremiah/36#v22'],
  'penknife':['A small knife used by a writer. Here an instrument of writing is turned against the written roll.','Jeremiah 36:23','jeremiah/36#v23'],
  'scribe':['A person trained to write. Baruch takes down the words Jeremiah speaks.','Jeremiah 36:32','jeremiah/36#v32'],
  'dungeon':['Here a deep pit used as a prison. Jeremiah has to be lowered into it by ropes.','Jeremiah 38:6','jeremiah/38#v6'],
  'clouts':['Pieces of old cloth. What use could they be to a man being lifted with cords?','Jeremiah 38:11','jeremiah/38#v11'],
  'victuals':['Food or provisions. The captain sends Jeremiah away with something for the journey.','Jeremiah 40:5','jeremiah/40#v5'],
  'furbish':['Polish or make bright. The spears are being prepared for battle.','Jeremiah 46:4','jeremiah/46#v4'],
  'brigandines':['Protective coats of armour. The soldiers are told to put them on as the horsemen take their places.','Jeremiah 46:4','jeremiah/46#v4'],
  'lees':['Sediment that settles in wine. Moab is pictured as wine that has never been poured into a fresh container.','Jeremiah 48:11','jeremiah/48#v11'],
  'render unto':['Here to repay. The acts committed in Zion are to be brought back upon Babylon.','Jeremiah 51:24','jeremiah/51#v24'],
  'caldrons':['Large pots. Here they are among the items of brass carried away from the temple.','Jeremiah 52:18','jeremiah/52#v18'],
  'diet':['A regular allowance of food. The final line measures the provision for the king one day at a time.','Jeremiah 52:34','jeremiah/52#v34'],
  'tributary':['Obliged to make payments to a ruler. The woman once described as a princess must now pay tribute.','Lamentations 1:1','lamentations/1#v1'],
  'weepeth sore':['Weeps bitterly. The tears are still on her cheeks as she looks for someone to comfort her.','Lamentations 1:2','lamentations/1#v2'],
  'straits':['Narrow places or tight circumstances. The pursuers catch up where escape is difficult.','Lamentations 1:3','lamentations/1#v3'],
  'the ways of zion':['The roads leading to Zion. The poem imagines them mourning the missing crowds.','Lamentations 1:4','lamentations/1#v4'],
  'wonderfully':['Here in a way that astonishes those who see it. The surprise is the depth of the fall.','Lamentations 1:9','lamentations/1#v9'],
  'swoon':['Faint or lose strength. The cries of the children in the streets explain the grief of the witness.','Lamentations 2:11','lamentations/2#v11'],
  'discovered':['Brought to light. What the prophets failed to uncover was the wrongdoing of their own people.','Lamentations 2:14','lamentations/2#v14'],
  'watches':['Divisions of the night. The call to pray reaches someone awake while others might sleep.','Lamentations 2:19','lamentations/2#v19'],
  'hewn stone':['Stone shaped by cutting. Imagine trying to find a way through a road deliberately walled up.','Lamentations 3:9','lamentations/3#v9'],
  'wormwood':['A bitter plant. The speaker describes misery as something he has been made to drink.','Lamentations 3:15','lamentations/3#v15'],
  'subvert':['Overturn or undermine. Here it means denying someone a fair hearing in a dispute.','Lamentations 3:36','lamentations/3#v36'],
  'earthen pitchers':['Clay jars made by a potter. The speaker asks what has become of people once prized like gold.','Lamentations 4:2','lamentations/4#v2'],
  'cleaveth':['Sticks fast. Thirst has left a child unable to move his tongue freely.','Lamentations 4:4','lamentations/4#v4'],
  'visage':['A face or outward appearance. The people who pass these sufferers no longer recognise them.','Lamentations 4:8','lamentations/4#v8'],
  'pitiful':['Here full of pity or compassion. The word makes the horror of the famine harder to take in.','Lamentations 4:10','lamentations/4#v10'],
  'sodden':['Boiled or cooked in liquid. The poem tells how far starvation drove people in the city.','Lamentations 4:10','lamentations/4#v10'],
  'aliens':['People from elsewhere. Strangers now occupy the houses the speakers once called their own.','Lamentations 5:2','lamentations/5#v2'],
  'and are not':['Here, are no longer alive. The generation speaking still bears the consequences of what its fathers did.','Lamentations 5:7','lamentations/5#v7'],
  'to grind':['To crush grain into meal. The young men are made to work while children stagger under loads of wood.','Lamentations 5:13','lamentations/5#v13'],
  'renew':['Restore or make fresh again. The people remember earlier days as they ask to be turned back to the LORD.','Lamentations 5:21','lamentations/5#v21'],
  'bosom':['Here the breast or embrace of a mother. A child’s question gives way to a picture of failing strength.','Lamentations 2:12','lamentations/2#v12'],
  'a mark':['A target. The speaker feels the archer has singled him out.','Lamentations 3:12','lamentations/3#v12'],
  'derision':['A subject of ridicule. A song about someone can be a way of humiliating him in public.','Lamentations 3:14','lamentations/3#v14'],
  'peril':['Danger. Even the task of getting food puts people at risk of losing their lives.','Lamentations 5:9','lamentations/5#v9'],
  'infolding':['Folding in or turning back upon itself. The prophet watches fire moving within a great cloud.','Ezekiel 1:4','ezekiel/1#v4'],
  'terrible':['Here awe-inspiring or fearsome. The comparison is with the appearance of crystal above the living creatures.','Ezekiel 1:22','ezekiel/1#v22'],
  'impudent':['Shamelessly bold. Notice the description of the hearts of the people to whom Ezekiel must speak.','Ezekiel 2:4','ezekiel/2#v4'],
  'stiffhearted':['Stubborn or unwilling to yield. The condition of the hearers makes the next instruction to speak all the more striking.','Ezekiel 2:4','ezekiel/2#v4'],
  'dismayed':['Discouraged or frightened. A hostile look can trouble a speaker as much as a spoken threat.','Ezekiel 2:6','ezekiel/2#v6'],
  'astonished':['Stunned. Ezekiel sits among the captives for seven days before the next word comes.','Ezekiel 3:15','ezekiel/3#v15'],
  'watchman':['A person posted to keep lookout and sound a warning. Here the warning depends on hearing a word from the LORD.','Ezekiel 3:17','ezekiel/3#v17'],
  'pourtray':['Draw or depict. Ezekiel is to make a picture of Jerusalem on a tile.','Ezekiel 4:1','ezekiel/4#v1'],
  'cast a mount':['Build up a mound against a city. The raised ground gives attackers a way to approach its defences.','Ezekiel 4:2','ezekiel/4#v2'],
  'battering rams':['Engines for striking a wall or gate repeatedly to break it down. Picture them all around the model city.','Ezekiel 4:2','ezekiel/4#v2'],
  'balances':['Scales for comparing weights. Here the prophet will weigh even the hair cut from his head.','Ezekiel 5:1','ezekiel/5#v1'],
  'pourtrayed':['Depicted or drawn. The images cover the wall around the prophet.','Ezekiel 8:10','ezekiel/8#v10'],
  'inkhorn':['A vessel for a writer’s ink. This equipment distinguishes one man in linen from those carrying weapons.','Ezekiel 9:2','ezekiel/9#v2'],
  'stuff for removing':['Belongings packed for a move. The people can watch the prophet preparing to leave before they know why.','Ezekiel 12:3','ezekiel/12#v3'],
  'daubed':['Spread or smeared a coating on a surface. The storm will test what the builders have covered up.','Ezekiel 13:10','ezekiel/13#v10'],
  'untempered morter':['Here a coating that fails to hold up under the storm. A reassuring surface hides the condition of the wall.','Ezekiel 13:10','ezekiel/13#v10'],
  'pin':['A peg for hanging something up. Could someone make even this simple household article from the wood in question?','Ezekiel 15:3','ezekiel/15#v3'],
  'nativity':['Birth. The account of the city begins with the care that a newborn child ought to have received.','Ezekiel 16:4','ezekiel/16#v4'],
  'swaddled':['Wrapped in cloths as a newborn. The absence of this ordinary care underlines the abandonment of the child.','Ezekiel 16:4','ezekiel/16#v4'],
  'divers colours':['Several different colours. The riddle invites us to picture the plumage of the eagle before asking whom it represents.','Ezekiel 17:3','ezekiel/17#v3'],
  'sour grapes':['Grapes whose sharp taste makes teeth feel uncomfortable. In the proverb, one generation eats and another feels the effect.','Ezekiel 18:2','ezekiel/18#v2'],
  'parting of the way':['The fork where a road divides. The king has to decide which direction his army will take.','Ezekiel 21:21','ezekiel/21#v21'],
  'scum':['Impurity clinging to the pot. Follow what happens after all the pieces of meat are taken out.','Ezekiel 24:6','ezekiel/24#v6'],
  'broidered':['Embroidered or decorated with needlework. Even the sail of this ship is costly.','Ezekiel 27:7','ezekiel/27#v7'],
  'shroud':['Here a covering that gives shade. Picture the spread of branches above those living beneath the tree.','Ezekiel 31:3','ezekiel/31#v3'],
  'fold':['A place where a flock can rest in safety. The sheep that were scattered are to lie down together.','Ezekiel 34:14','ezekiel/34#v14'],
  'sinews':['Strong bands of tissue that connect parts of the body. The bodies in the valley are joined together before they breathe.','Ezekiel 37:8','ezekiel/37#v8'],
  'measuring reed':['A long rod of known length. Notice how the guide establishes the measure before describing the buildings.','Ezekiel 40:3','ezekiel/40#v3'],
  'hand breadth':['A measure based on the width of a hand. The cubit used for this reed includes an extra hand breadth.','Ezekiel 40:5','ezekiel/40#v5'],
  'just balances':['Scales that weigh fairly. The demand for justice reaches the equipment people use for ordinary trade.','Ezekiel 45:10','ezekiel/45#v10'],
  'utter gate':['The outer gate. Follow the guide as he takes Ezekiel around the outside to see the water again.','Ezekiel 47:2','ezekiel/47#v2'],
  'marishes':['Marshes or wet low ground. These places are singled out when the prophet describes the healing of the waters.','Ezekiel 47:11','ezekiel/47#v11'],
  'foursquare':['Square in shape. The same measure is given for both sides of the portion set apart.','Ezekiel 48:20','ezekiel/48#v20'],
  'briers and thorns':['Prickly growth. The words and looks of those around the prophet are pictured as things that can hurt him.','Ezekiel 2:6','ezekiel/2#v6'],
  'calkers':['Workers who seal the seams of a ship to keep water out. Consider the skills required to keep the vessel afloat.','Ezekiel 27:9','ezekiel/27#v9'],
  'mariners':['Sailors. The picture of Tyre gathers seafaring people from many places around a single ship.','Ezekiel 27:9','ezekiel/27#v9'],
  'well favoured':['Good-looking. The list of qualifications for palace service includes appearance as well as ability.','Daniel 1:4','daniel/1#v4'],
  'cunning in knowledge':['Skilled in what they know. The phrase here commends ability to learn and understand.','Daniel 1:4','daniel/1#v4'],
  'daily provision':['An allowance supplied each day. The king decides both what is to be served and how long the training will last.','Daniel 1:5','daniel/1#v5'],
  'worse liking':['Less healthy in appearance. The official fears the king will see a difference in the faces of those in his care.','Daniel 1:10','daniel/1#v10'],
  'prove thy servants':['Put your servants to the test. Daniel asks the steward to judge the result after ten days.','Daniel 1:12','daniel/1#v12'],
  'pulse':['Food from plants. Here it is the simple fare Daniel requests with water for a short trial.','Daniel 1:12','daniel/1#v12'],
  'countenances':['Faces. The steward can see for himself how each group looks at the end of the trial.','Daniel 1:13','daniel/1#v13'],
  'syriack':['The KJV name here for Aramaic. Inspect the greeting to the king and compare the language of the words just before it.','Daniel 2:4','daniel/2#v4'],
  'fellows':['Companions. Daniel has just brought the danger to the attention of the other three young men.','Daniel 2:18','daniel/2#v18'],
  'not careful':['Here the men feel no anxious need to prepare a defence. They already know what they will refuse to do.','Daniel 3:16','daniel/3#v16'],
  'hosen':['Clothing worn on the legs. The list makes clear how fully dressed the men are as they enter the fire.','Daniel 3:21','daniel/3#v21'],
  'watcher':['Here a heavenly figure who comes down in the dream and announces what is to happen to the tree.','Daniel 4:13','daniel/4#v13'],
  'dissolving of doubts':['Solving difficulties. The speaker remembers an interpreter who could untangle a hard question.','Daniel 5:12','daniel/5#v12'],
  'weighed in the balances':['Tested as though on scales. The speaker tells the king that he has fallen short.','Daniel 5:27','daniel/5#v27'],
  'royal statute':['A rule made by the king. Notice how the officials try to make their proposed restriction binding.','Daniel 6:7','daniel/6#v7'],
  'aforetime':['Previously. The act that now carries a penalty is part of an old habit of prayer.','Daniel 6:10','daniel/6#v10'],
  'sore displeased':['Deeply upset. Pay attention to the person at whom the king directs his anger.','Daniel 6:14','daniel/6#v14'],
  'dominion':['Authority to rule. Compare the duration of this rule with the seasons allowed to the beasts.','Daniel 7:14','daniel/7#v14'],
  'wear out':['Exhaust by persistent pressure. The saints face hostility over a period of time.','Daniel 7:25','daniel/7#v25'],
  'notable horn':['A horn that stands out. Its prominence prepares for the explanation in verse 21.','Daniel 8:5','daniel/8#v5'],
  'indignation':['Anger or wrath. The explanation draws attention to the limit appointed for this time of anger.','Daniel 8:19','daniel/8#v19'],
  'supplications':['Earnest pleas for help. Daniel is about to ask for mercy for a whole people.','Daniel 9:3','daniel/9#v3'],
  'defer not':['Do not delay. Notice the urgency of the short requests near the end of the prayer.','Daniel 9:19','daniel/9#v19'],
  'pleasant bread':['Choice or desirable food. The speaker describes what he went without during three weeks of mourning.','Daniel 10:3','daniel/10#v3'],
  'seal the book':['Close up and secure the written record. The command concerns the keeping of the words until an appointed time.','Daniel 12:4','daniel/12#v4'],
  'loruhamah':['The name given to Hosea’s daughter. The next words explain what Israel will lose. Compare the reversal in Hosea 2:23.','Hosea 1:6','hosea/1#v6'],
  'loammi':['The child’s name announces that Israel is disowned. Read the promise to those same people in the next verse.','Hosea 1:9','hosea/1#v9'],
  'discover':['Here, to uncover something and expose it to view. Notice whose eyes will see it.','Hosea 2:10','hosea/2#v10'],
  'baalim':['A plural form of Baal. The incense in this verse and the names in verse 17 identify the rival objects of worship.','Hosea 2:13','hosea/2#v13'],
  'ishi':['My husband. The name evokes a marriage. Compare the three promises of betrothal in verses 19 and 20.','Hosea 2:16','hosea/2#v16'],
  'baali':['My master or my lord. The sound of the name recalls the Baalim of the following verse.','Hosea 2:16','hosea/2#v16'],
  'betroth':['To pledge marriage. Notice who gives the pledge and how long it is to stand.','Hosea 2:19','hosea/2#v19'],
  'teraphim':['Images associated with household worship. Compare the images in the house of Micah in Judges 17:5.','Hosea 3:4','hosea/3#v4'],
  'languish':['To grow weak or waste away. The losses in this verse reach even the birds and fish.','Hosea 4:3','hosea/4#v3'],
  'stocks':['Here, pieces of wood to which people turn for an answer. Put the staff beside them as you read.','Hosea 4:12','hosea/4#v12'],
  'heifer':['A young female cow. Watch the animal pull back in this verse and compare the trained animal of Hosea 10:11.','Hosea 4:16','hosea/4#v16'],
  'bound':['A boundary marker for a piece of land. Moving it could take part of a neighbour’s field. Compare Deuteronomy 19:14.','Hosea 5:10','hosea/5#v10'],
  'kneaded':['Worked the dough by hand. The baker can now wait while the leaven does its work.','Hosea 7:4','hosea/7#v4'],
  'cornfloor':['The place where grain was threshed. Here the prophet interrupts the rejoicing at harvest.','Hosea 9:1','hosea/9#v1'],
  'firstripe':['The earliest fruit to ripen. Imagine the delight of finding the first fig on a tree.','Hosea 9:10','hosea/9#v10'],
  'hemlock':['Here, a harmful plant springing up in cultivated ground. The prophet compares it to the result of false oaths.','Hosea 10:4','hosea/10#v4'],
  'clods':['Lumps of soil turned up by ploughing. Breaking them prepares the ground for seed.','Hosea 10:11','hosea/10#v11'],
  'fallow':['Left uncultivated. The call to break up the ground is followed by a call to seek the LORD.','Hosea 10:12','hosea/10#v12'],
  'similitudes':['Comparisons or likenesses. Think of the oven in Hosea 7:4 and the trained heifer in Hosea 10:11.','Hosea 12:10','hosea/12#v10'],
  'travailing':['In the pains of childbirth. The second half of the verse directs attention to the child.','Hosea 13:13','hosea/13#v13'],
  'asshur':['Assyria. The people renounce their reliance on a foreign power they once sought out. Compare Hosea 5:13.','Hosea 14:3','hosea/14#v3'],
  'barked':['Stripped the bark from. The exposed branches look white where the bark has been removed.','Joel 1:7','joel/1#v7'],
  'languisheth':['Fails or dwindles. The oil supply is failing along with the harvest of grain and grapes.','Joel 1:10','joel/1#v10'],
  'vinedressers':['Workers who tend vines. The people who worked towards a harvest are now called to mourn its loss.','Joel 1:11','joel/1#v11'],
  'garners':['Places where grain is stored. The verse moves from ruined seed in the soil to empty storehouses.','Joel 1:17','joel/1#v17'],
  'ranks':['Ordered rows of those on the march. The next verse pictures each keeping to a path without jostling another.','Joel 2:7','joel/2#v7'],
  'closet':['A private room or chamber. Even the newly married pair are called out to the gathering.','Joel 2:16','joel/2#v16'],
  'hinder':['Here, farther back or towards the rear. Trace the description from the face of the army to its other end.','Joel 2:20','joel/2#v20'],
  'vats':['Containers that collect liquid as fruit is pressed. Here wine and oil overflow their vessels.','Joel 2:24','joel/2#v24'],
  'parted':['Divided up. The nations have scattered the people and apportioned their land.','Joel 3:2','joel/3#v2'],
  'pruninghooks':['Blades used for trimming vines or branches. Here they are turned into weapons. Compare Isaiah 2:4.','Joel 3:10','joel/3#v10'],
  'fats':['Here, vats where liquid collects from a press. The same harvest picture appears in Joel 2:24.','Joel 3:13','joel/3#v13'],
  'herdmen':['People who tend livestock. In Amos 7:15 the prophet tells what he was doing when the LORD called him.','Amos 1:1','amos/1#v1'],
  'threshed':['Beat or crushed as grain is separated from its husks. Here farm equipment gives a picture of violence against Gilead.','Amos 1:3','amos/1#v3'],
  'gin':['A trap. The question asks what must have been set in place before a bird could be caught.','Amos 3:5','amos/3#v5'],
  'kine':['Cows. Amos borrows a picture from the pasture to confront comfortable people who crush the needy.','Amos 4:1','amos/4#v1'],
  'cleanness':['Here the teeth are clean for lack of anything to eat. The next words name the shortage of bread.','Amos 4:6','amos/4#v6'],
  'blasting':['The scorching or withering of crops. It appears with mildew among the losses in the fields.','Amos 4:9','amos/4#v9'],
  'hewn':['Cut and shaped. Preparing the stones cost labour, yet those who built the houses will lose the use of them.','Amos 5:11','amos/5#v11'],
  'bribe':['A payment meant to influence a decision. Look at who loses a fair hearing at the gate.','Amos 5:12','amos/5#v12'],
  'viol':['A stringed instrument. Amos lets the reader hear the music that goes with the feast.','Amos 6:5','amos/6#v5'],
  'plumbline':['A line with a weight on the end. A builder lets it hang freely to check whether a wall stands upright.','Amos 7:7','amos/7#v7'],
  'sycomore':['Here, a kind of fig tree. Amos speaks of gathering its fruit as well as tending animals.','Amos 7:14','amos/7#v14'],
  'ephah':['A measure for dry goods such as grain. Shrinking the measure lets a seller give the buyer less.','Amos 8:5','amos/8#v5'],
  'refuse':['Here, the inferior part that would normally be thrown away. The sellers hope to make a profit even on that.','Amos 8:6','amos/8#v6'],
  'sieve':['A tool with openings through which some material falls when shaken. Watch what happens to even the smallest grain in this comparison.','Amos 9:9','amos/9#v9'],
  'ambassador':['A messenger sent to speak for another. Listen for the appeal to the nations that follows.','Obadiah 1:1','obadiah/1#v1'],
  'grapegatherers':['Workers who collect ripe grapes. The question depends on the expectation that a few grapes would be left.','Obadiah 1:5','obadiah/1#v5'],
  'confederacy':['An alliance. Those bound by an agreement of peace are the very people who have deceived Edom.','Obadiah 1:7','obadiah/1#v7'],
  'stoodest':['You stood. Look at the phrase that tells where Edom stood while strangers entered Jerusalem.','Obadiah 1:11','obadiah/1#v11'],
  'crossway':['A place where paths meet or divide. Someone posted there could intercept people escaping from the city.','Obadiah 1:14','obadiah/1#v14'],
  'stubble':['Dry stalks remaining after harvest. Beside fire and flame, the picture suggests how quickly they can burn.','Obadiah 1:18','obadiah/1#v18'],
  'contentions':['Quarrels. The next verse lets us hear the claims to rival leaders that lie behind the report.','1 Corinthians 1:11','1-corinthians/1#v11'],
  'stumblingblock':['Something a person trips over. Here the stumbling point is that the Christ being proclaimed was crucified.','1 Corinthians 1:23','1-corinthians/1#v23'],
  'demonstration':['A showing or making evident. The next verse identifies what the hearers’ faith should rest upon.','1 Corinthians 2:4','1-corinthians/2#v4'],
  'husbandry':['Here, cultivated land. Paul and Apollos are workers, and the whole congregation is the field.','1 Corinthians 3:9','1-corinthians/3#v9'],
  'masterbuilder':['The person directing construction. Paul describes laying a foundation on which others will build.','1 Corinthians 3:10','1-corinthians/3#v10'],
  'offscouring':['The dirt removed by scrubbing something clean. Paul uses the image for the contempt shown to the apostles.','1 Corinthians 4:13','1-corinthians/4#v13'],
  'railer':['A person who abuses others with words. Notice where Paul puts such speech in his list.','1 Corinthians 5:11','1-corinthians/5#v11'],
  'extortioner':['A person who takes what belongs to another by force or unfair pressure.','1 Corinthians 5:11','1-corinthians/5#v11'],
  'esteemed':['Regarded or valued. The question concerns the place given to a person in the eyes of the congregation.','1 Corinthians 6:4','1-corinthians/6#v4'],
  'incontinency':['Lack of self-control. The verse speaks to both spouses and calls for mutual agreement.','1 Corinthians 7:5','1-corinthians/7#v5'],
  'carefulness':['Here, anxious concern. Follow the contrast between responsibilities that can divide a person’s attention.','1 Corinthians 7:32','1-corinthians/7#v32'],
  'edifieth':['Builds up. The builder’s image helps distinguish the effect of love on another person from the swelling of one’s own pride.','1 Corinthians 8:1','1-corinthians/8#v1'],
  'dispensation':['Here, a responsibility entrusted to someone. Compare the steward’s task in 1 Corinthians 4:1–2.','1 Corinthians 9:17','1-corinthians/9#v17'],
  'temperate':['Self-controlled. A competitor exercises restraint during training for the sake of a prize.','1 Corinthians 9:25','1-corinthians/9#v25'],
  'shambles':['The meat market. The next verses move from food for sale to a dinner invitation.','1 Corinthians 10:25','1-corinthians/10#v25'],
  'contentious':['Inclined to quarrel or prolong a dispute.','1 Corinthians 11:16','1-corinthians/11#v16'],
  'diversities':['Different kinds. The gifts vary while the Spirit who gives them remains the same.','1 Corinthians 12:4','1-corinthians/12#v4'],
  'administrations':['Ways of serving. These different ministries come under the same Lord.','1 Corinthians 12:5','1-corinthians/12#v5'],
  'vaunteth':['Boasts or parades its own importance. Read this expression beside the one about being puffed up.','1 Corinthians 13:4','1-corinthians/13#v4'],
  'edification':['Building up the hearers. Compare the question about a listener who cannot understand in verse 16.','1 Corinthians 14:3','1-corinthians/14#v3'],
  'signification':['Meaning. A voice can carry meaning even when a listener does not understand the language.','1 Corinthians 14:10','1-corinthians/14#v10'],
  'firstfruits':['The first portion of a harvest. Read verse 23 to see who follows Christ in Paul’s comparison.','1 Corinthians 15:20','1-corinthians/15#v20'],
  'communications':['Here the company people keep and their dealings with one another. The warning concerns how others shape conduct.','1 Corinthians 15:33','1-corinthians/15#v33'],
  'terrestrial':['Belonging to the earth. Compare what Paul calls celestial, belonging to the heavens.','1 Corinthians 15:40','1-corinthians/15#v40'],
  'adversaries':['People who oppose the work. Their presence does not keep Paul from recognizing an open door.','1 Corinthians 16:9','1-corinthians/16#v9'],
  'quit you':['Here, conduct yourselves. Read the next two words and the surrounding commands for the sense of courage.','1 Corinthians 16:13','1-corinthians/16#v13'],
  'fare':['The cost of passage. Jonah pays for a place aboard the ship for Tarshish.','Jonah 1:3','jonah/1#v3'],
  'tempest':['A violent storm. This one threatens to break the ship apart.','Jonah 1:4','jonah/1#v4'],
  'wares':['Goods carried as cargo. The crew throws them overboard to lighten the vessel.','Jonah 1:5','jonah/1#v5'],
  'shipmaster':['The captain. His first request to the sleeping passenger is that he rise and pray.','Jonah 1:6','jonah/1#v6'],
  'tempestuous':['Stormy, in violent motion. Even the effort to row to land meets this sea.','Jonah 1:11','jonah/1#v11'],
  'vows':['Solemn promises. The sailors address these to the LORD after the sea grows calm.','Jonah 1:16','jonah/1#v16'],
  'billows':['Great swelling waves. Jonah addresses the Lord as the one to whom the waves belong.','Jonah 2:3','jonah/2#v3'],
  'compassed':['Surrounded. Verse 5 repeats the image with weeds wrapped around Jonah’s head.','Jonah 2:3','jonah/2#v3'],
  'nobles':['People of high rank who join the king in issuing the decree.','Jonah 3:7','jonah/3#v7'],
  'booth':['A temporary shelter. Jonah builds one while he waits to see what becomes of Nineveh.','Jonah 4:5','jonah/4#v5'],
  'gourd':['The plant that grows over Jonah to shade his head. Its brief life becomes the subject of a question.','Jonah 4:6','jonah/4#v6'],
  'vehement':['Forceful or intense. The east wind comes just as the sun begins to beat down on Jonah.','Jonah 4:8','jonah/4#v8'],
  'sixscore':['Six twenties, or 120. With “thousand” the count here exceeds 120,000 people.','Jonah 4:11','jonah/4#v11'],
  'poll':['Cut the hair short. Here a shaved head expresses grief over children taken captive.','Micah 1:16','micah/1#v16'],
  'devise':['Plan or contrive. What the powerful work out in bed they carry out in daylight.','Micah 2:1','micah/2#v1'],
  'heritage':['An inheritance. Here a family stands to lose its land to someone powerful enough to seize it.','Micah 2:2','micah/2#v2'],
  'doleful':['Full of sorrow. Listen for the speaker’s grief over the loss of the fields.','Micah 2:4','micah/2#v4'],
  'flay':['Strip off the skin. Micah uses a butcher’s work to picture the rulers’ treatment of their own people.','Micah 3:3','micah/3#v3'],
  'caldron':['A large cooking vessel. The next verse turns from this brutal kitchen scene to the cries of the rulers.','Micah 3:3','micah/3#v3'],
  'abhor':['Regard with loathing. The very leaders charged with justice recoil from it.','Micah 3:9','micah/3#v9'],
  'equity':['Fairness in judgment. Micah charges those in power with twisting it.','Micah 3:9','micah/3#v9'],
  'hire':['Payment for work. Micah places what the priests receive alongside rewards to judges and money for prophets.','Micah 3:11','micah/3#v11'],
  'halteth':['Limps or walks with difficulty. The LORD promises to gather the very ones who struggle to walk.','Micah 4:6','micah/4#v6'],
  'siege':['The surrounding of a place by an attacking force. The city is under pressure as the call to gather goes out.','Micah 5:1','micah/5#v1'],
  'travaileth':['Labours in childbirth. The birth marks the end of a period of waiting.','Micah 5:3','micah/5#v3'],
  'wherewith':['With what? The worshipper is asking what to bring when coming before the LORD.','Micah 6:6','micah/6#v6'],
  'scant':['Short of the proper amount. A measure that holds too little cheats a customer.','Micah 6:10','micah/6#v10'],
  'brier':['A thorny shrub. Even the best person in this comparison is painful to approach.','Micah 7:4','micah/7#v4'],
  'subdue':['Bring under control. Here the enemies to be overcome are the people’s own sins.','Micah 7:19','micah/7#v19'],
  'acquit':['Declare free of guilt. Consider how this statement sits beside the LORD being slow to anger.','Nahum 1:3','nahum/1#v3'],
  'sunder':['Apart. Bonds that kept the people captive are broken in pieces.','Nahum 1:13','nahum/1#v13'],
  'munition':['The fortified place or defensive works to be guarded as the attacker approaches.','Nahum 2:1','nahum/2#v1'],
  'justle':['Knock against one another. Picture the movement of chariots even in a broad street.','Nahum 2:4','nahum/2#v4'],
  'whelp':['A young animal, here a lion cub once able to walk without fear.','Nahum 2:11','nahum/2#v11'],
  'ravin':['Prey seized by force. The contents of the dens tell how the lion fed its family.','Nahum 2:12','nahum/2#v12'],
  'pransing':['Prancing, moving with high, springing steps. Hear the horses amid the noise of wheels.','Nahum 3:2','nahum/3#v2'],
  'morter':['Mortar, material used to bind bricks. The defenders work at the kiln before the siege.','Nahum 3:14','nahum/3#v14'],
  'crowned':['Those wearing crowns, the city’s rulers. They disappear like insects leaving a hedge.','Nahum 3:17','nahum/3#v17'],
  'bruit':['A report or piece of news. People far away hear what happened to the king.','Nahum 3:19','nahum/3#v19'],
  'grievance':['Trouble or injury. The prophet sees the harm done when people stir up strife.','Habakkuk 1:3','habakkuk/1#v3'],
  'slacked':['Made slack or ineffective. Notice what happens to judgments when the wicked surround the righteous.','Habakkuk 1:4','habakkuk/1#v4'],
  'compass':['Surround. The wicked have hemmed in the righteous, with consequences for the judgments that follow.','Habakkuk 1:4','habakkuk/1#v4'],
  'regard':['Look closely, pay attention. The hearers are directed to watch what happens among the nations.','Habakkuk 1:5','habakkuk/1#v5'],
  'angle':['A fishing hook. The next two images show larger catches taken in nets.','Habakkuk 1:15','habakkuk/1#v15'],
  'drag':['A fishing net drawn through the water. Here the captors will even burn incense to it.','Habakkuk 1:15','habakkuk/1#v15'],
  'reproved':['Corrected or rebuked. The prophet is already thinking about his own reply.','Habakkuk 2:1','habakkuk/2#v1'],
  'tables':['Writing tablets. The vision is to be put where it can be read plainly.','Habakkuk 2:2','habakkuk/2#v2'],
  'ladeth':['Loads or burdens. The man adding to his possessions is pictured weighing himself down.','Habakkuk 2:6','habakkuk/2#v6'],
  'beam':['A large structural timber. Habakkuk imagines a reply coming from the wood of the house.','Habakkuk 2:11','habakkuk/2#v11'],
  'quivered':['Trembled. The prophet describes what the voice did to his lips and bones.','Habakkuk 3:16','habakkuk/3#v16'],
  'lively':['Living, full of life. Peter ties this hope to the resurrection of Jesus Christ from the dead.','1 Peter 1:3','1-peter/1#v3'],
  'undefiled':['Unstained, free of corruption. The word describes an inheritance kept for those who will receive it.','1 Peter 1:4','1-peter/1#v4'],
  'heaviness':['Grief or sorrow. The same people who rejoice are distressed by many kinds of trial.','1 Peter 1:6','1-peter/1#v6'],
  'signify':['Indicate or make known. The prophets ask what the Spirit was pointing to about Christ.','1 Peter 1:11','1-peter/1#v11'],
  'sojourning':['Living for a time away from home. It recalls the strangers addressed at the opening of the letter.','1 Peter 1:17','1-peter/1#v17'],
  'unfeigned':['Genuine, free of pretence. The next part of the verse asks these believers to love one another fervently.','1 Peter 1:22','1-peter/1#v22'],
  'guile':['Deliberate deceit. Verse 22 returns to the word in its account of the speech of Christ.','1 Peter 2:1','1-peter/2#v1'],
  'disallowed':['Rejected as unsuitable. The stone that people dismiss is precious in the sight of God.','1 Peter 2:4','1-peter/2#v4'],
  'cloke':['A covering. Peter warns that a claim of freedom can be used to hide an evil purpose.','1 Peter 2:16','1-peter/2#v16'],
  'buffeted':['Struck with blows. The reason for the mistreatment matters to the question Peter asks.','1 Peter 2:20','1-peter/2#v20'],
  'reviled':['Abused in speech. Notice the refusal to answer an insult with another.','1 Peter 2:23','1-peter/2#v23'],
  'plaiting':['Braiding or weaving together strands of hair.','1 Peter 3:3','1-peter/3#v3'],
  'railing':['Insulting or abusive speech. Peter calls for a blessing in return.','1 Peter 3:9','1-peter/3#v9'],
  'eschew':['Turn away from, avoid. The instruction goes on to describe positive work for peace.','1 Peter 3:11','1-peter/3#v11'],
  'ensue':['Follow after or pursue. Seeking peace requires going after it.','1 Peter 3:11','1-peter/3#v11'],
  'revellings':['Wild or disorderly celebrations. These belong to the former life Peter describes.','1 Peter 4:3','1-peter/4#v3'],
  'grudging':['Grumbling or complaining about what one is called to give a guest.','1 Peter 4:9','1-peter/4#v9'],
  'busybody':['Someone who meddles in affairs belonging to others. Peter lists this among causes of deserved reproach.','1 Peter 4:15','1-peter/4#v15'],
  'constraint':['Compulsion. The elders are asked to take responsibility for the flock willingly.','1 Peter 5:2','1-peter/5#v2'],
  'ensamples':['Examples for others to follow. The elders teach in part by what the flock sees them do.','1 Peter 5:3','1-peter/5#v3'],
  'vigilant':['Alert to danger. The image of a lion on the prowl explains the need to keep watch.','1 Peter 5:8','1-peter/5#v8'],
  'signified':['Made known. The message here comes to John by an angel.','Revelation 1:1','revelation/1#v1'],
  'kindreds':['Families or peoples. The announcement reaches all the earth.','Revelation 1:7','revelation/1#v7'],
  'paps':['Breasts. The golden band goes round the chest.','Revelation 1:13','revelation/1#v13'],
  'girt':['Bound about or belted. Here it describes the position of a golden girdle.','Revelation 1:13','revelation/1#v13'],
  'fine brass':['Bright, refined metal compared here to metal glowing in a furnace.','Revelation 1:15','revelation/1#v15'],
  'candlestick':['A stand for a light. Revelation 1:20 explains what it represents here.','Revelation 2:5','revelation/2#v5'],
  'sufferest':['Allow or tolerate. The complaint concerns what the church lets a teacher do.','Revelation 2:20','revelation/2#v20'],
  'shivers':['Broken pieces. The image is of a clay vessel shattered by an iron rod.','Revelation 2:27','revelation/2#v27'],
  'spue':['Vomit or spit out. The image conveys strong disgust.','Revelation 3:16','revelation/3#v16'],
  'wretched':['Miserable or in a pitiable condition.','Revelation 3:17','revelation/3#v17'],
  'eyesalve':['A preparation applied to the eyes. The counsel concerns a church unaware of its blindness.','Revelation 3:18','revelation/3#v18'],
  'round about':['On every side of something.','Revelation 4:6','revelation/4#v6'],
  'vials':['Bowls or vessels. Here the golden vessels hold fragrant offerings.','Revelation 5:8','revelation/5#v8'],
  'odours':['Fragrant substances. John explains their relation to the prayers of the saints.','Revelation 5:8','revelation/5#v8'],
  'slain':['Killed. The verse specifies the testimony of those put to death.','Revelation 6:9','revelation/6#v9'],
  'dens':['Caves or other places of shelter.','Revelation 6:15','revelation/6#v15'],
  'censer':['A vessel for burning incense.','Revelation 8:3','revelation/8#v3'],
  'breastplates':['Pieces of armour covering the chest.','Revelation 9:9','revelation/9#v9'],
  'spiritually':['In a figurative sense. The names here describe what the city resembles.','Revelation 11:8','revelation/11#v8'],
  'accuser':['One who brings charges against others.','Revelation 12:10','revelation/12#v10'],
  'wrath':['Intense anger. The speaker identifies whose anger is in view and why.','Revelation 12:12','revelation/12#v12'],
  'captivity':['The state of being taken or held prisoner.','Revelation 13:10','revelation/13#v10'],
  'sickle':['A curved blade used to cut grain or other crops.','Revelation 14:15','revelation/14#v15'],
  'marvellous':['Worthy of wonder or astonishment.','Revelation 15:3','revelation/15#v3'],
  'fierceness':['Great intensity. Here it describes the force of wrath.','Revelation 16:19','revelation/16#v19'],
  'fornication':['Sexual immorality. Here it forms part of the picture of kings entangled with Babylon.','Revelation 17:2','revelation/17#v2'],
  'delicacies':['Luxuries or extravagant pleasures. Merchants profit from the demand for them.','Revelation 18:3','revelation/18#v3'],
  'costliness':['Great expense or wealth. Traders lament the loss of the city that enriched them.','Revelation 18:19','revelation/18#v19'],
  'omnipotent':['All-powerful.','Revelation 19:6','revelation/19#v6'],
  'arrayed':['Dressed or clothed.','Revelation 19:8','revelation/19#v8'],
  'vesture':['A garment or robe.','Revelation 19:13','revelation/19#v13'],
  'bottomless pit':['The abyss. This is where the dragon is shut up for a stated time.','Revelation 20:1','revelation/20#v1'],
  'delivered up':['Gave up or surrendered those held within.','Revelation 20:13','revelation/20#v13'],
  'adorned':['Dressed or made beautiful. The city is compared with a bride prepared for her husband.','Revelation 21:2','revelation/21#v2'],
  'jacinth':['A precious stone. Here it names the eleventh foundation.','Revelation 21:20','revelation/21#v20'],
  'yielded':['Produced or bore. The tree bears fruit each month.','Revelation 22:2','revelation/22#v2'],
  'verily':['Truly. Watch which assurance follows the repeated word in John.','John 5:24','john/5#v24']
 };
 var phrases=Object.keys(glossary).filter(function(t){return t.indexOf(' ')!==-1});
 function gloss(term,block,lo,hi){
  var entry=glossary[term];block.textContent='';
  if(Array.isArray(entry)){
   var p=paragraph(block,'One KJV use · ','small');
   p.appendChild(link(entry[1],'/bible/'+entry[2]));paragraph(block,entry[0])
  }
  // Offer only phrases that actually surround this occurrence in the verse.
  if(lo!==hi)return;
  phrases.forEach(function(phrase){
   var parts=phrase.split(' ');
   for(var j=0;j<parts.length;j++){
    if(parts[j]!==term)continue;
    var left=lo-j,right=left+parts.length-1;
    if(left<0||right>=verseWords.length||normalized(verseWords.slice(left,right+1).join(' '))!==phrase)continue;
    var extend=act('Study “'+phrase+'”',function(){
     start=left;end=-1;choose(right);by('term-clear').focus({preventScroll:true})
    });
    extend.className='text-button';block.appendChild(extend);
    break
   }
  })
 }
 // Match English headwords locally. The historical index includes homonyms.
 // Keep the entry detached from the current tray if the reader changes words.
 function wordbook(term){
  var box=by('term-wordbook');
  if(!box)return;
  box.textContent='';
  var target=make('div','');
  box.appendChild(target);
  loadJSON('/research/dictionary/historical-index.json').then(function(index){
   if(target.parentNode!==box)return;
   var entries=index.filter(function(row){return normalized(row.term)===term});
   if(!entries.length)return;
   var source=make('details','');
   source.className='wordbook';
   source.appendChild(make('summary','Wright’s Bible Word-Book · 1884'));
   paragraph(source,'Historical usage in the Bible and the Book of Common Prayer. Check the passages the author cites.','small');
   var grammar={sb:'noun',v:'verb',adv:'adverb',adj:'adjective',conj:'conjunction',prep:'preposition',pron:'pronoun'};
   entries.forEach(function(row){
    var name=grammar[row.partOfSpeech.replace(/[^a-z]/g,'')]||row.partOfSpeech;
    var a=link(row.term+' · '+name+' · leaf '+row.leaf,'/dictionary/historical/'+row.id);
    a.className='wordbook-link';
    source.appendChild(a);
    cite(a,'Wright, The Bible Word-Book (1884) · '+a.textContent)
   });
   target.appendChild(source);
   if(!box.hasAttribute('data-excerpts'))return;
   var ready=false;
   source.ontoggle=function(){
    if(!source.open||ready)return;
    ready=true;
    var status=paragraph(source,'Opening the source…','small');
    loadJSON('/research/facsimiles/bible-wordbook-1884.json').then(function(book){
     if(target.parentNode!==box)return;
     var parts=entries.map(function(row){
      var next=index[index.indexOf(row)+1];
      var leaf=book.pages[row.leaf].text;
      if(leaf.slice(row.start,row.start+row.term.length)!==row.term)throw Error();
      var stop=next&&next.leaf===row.leaf?next.start:leaf.length;
      return leaf.slice(row.start,stop).trim()
     });
     status.textContent='Entry openings from uncorrected OCR. A definition can continue on another page. Check the scan before quoting.';
     parts.forEach(function(value,i){
      paragraph(source,value,'wordbook-excerpt');
      source.appendChild(link('Read the scan · leaf '+entries[i].leaf,'/collections/bible-wordbook-1884?leaf='+entries[i].leaf))
     })
    }).catch(function(){status.textContent='The scan text could not be loaded. Use the entry link above to check the source.'})
   }
  }).catch(function(){
   if(target.parentNode===box)target.appendChild(link('Check the historical dictionary','/dictionary/historical?q='+encodeURIComponent(term)))
  })
 }
 // Verse maps preserve splits and differing numbering across the two traditions.
 // A selected English word is never used to infer a source-language alignment.
 function language(){
  var block=by('tray-language'),ticket=++sourceRequest,nt=+b>=39,ref=heading+selected,
      key='KJV.'+('0'+(+b+1)).slice(-2)+'.'+('00'+c).slice(-3),path='/research/morphology/',
      code=key+'.'+('00'+selected).slice(-3);
  block.textContent='Opening the source text…';
  var kind=languages[selected];
  function tokenLanguage(token){
   if(nt)return 'grc';
   var tags=token.analyses.map(function(a){return (a.morph||'').charAt(0)});
   return tags.indexOf('A')>=0?'arc':tags.indexOf('H')>=0?'he':''
  }
  function label(){
   var footer=paragraph(block,'','small');
   footer.appendChild(link(nt?'Robinson Textus Receptus · Public domain':'Open Scriptures Hebrew Bible · CC BY 4.0',path+'README.md'));
   footer.appendChild(document.createTextNode(' · '));
   footer.appendChild(link('Strong’s · CC BY-SA','/research/STRONGS-SOURCE.md'));
   block.appendChild(link('Study the grammar of '+ref,'/morphology?q='+encodeURIComponent(ref)))
  }
  function missing(){
   if(ticket!==sourceRequest)return;
   block.textContent='';paragraph(block,'A mapped source text could not be opened for this verse.');
   block.appendChild(act('Try again',language));label()
  }
  loadJSON(path+'maps/'+key+'.json').then(function(index){
   if(ticket!==sourceRequest)return;
   var list=index[code];
   if(!list||!list.length){missing();return}
   return Promise.all(list.map(function(mapping){
    var ch=mapping[1].split('.')[1];
    if(!/^[a-z0-9-]+$/.test(mapping[0])||!/^\d+$/.test(ch))throw Error();
    return loadJSON(path+'chapters/'+mapping[0]+'/'+ch+'.json').then(function(chapter){return [mapping,chapter[mapping[1]]]})
   })).then(function(rows){
    if(ticket!==sourceRequest)return;
    block.textContent='';
    if(kind==='mixed')paragraph(block,'Hebrew and Aramaic occur in this verse. Choose a word to check its language.');
    if(kind==='arc')paragraph(block,'This passage is in Aramaic. The letters follow the same script as the surrounding Hebrew.');
    paragraph(block,'Choose a source word to see its dictionary entry. The mapping is by verse. A single English word can represent several source words or part of one.','small');
    rows.forEach(function(pair){
     var map=pair[0],row=pair[1],words=make('p',''),detail=make('div',''),lookup=0;
     if(!row)throw Error();
     words.className='tray-original';words.dir=nt?'ltr':'rtl';words.lang=nt?'grc':kind==='arc'?'arc':'he';
     detail.setAttribute('aria-live','polite');
     paragraph(block,map[1]+' · '+map[2],'small');
     row.tokens.forEach(function(token){
      var languageCode=tokenLanguage(token);
      var item=act(token.text.replace(/\//g,''),function(){
       var id=++lookup;
       Array.prototype.forEach.call(words.children,function(btn){btn.setAttribute('aria-pressed',String(item===btn))});
       detail.textContent='';
       var tags=token.analyses.map(function(x){return x.morph}).filter(Boolean).join(' / ');
       if(kind&&languageCode)paragraph(detail,languageCode==='arc'?'Aramaic':'Hebrew','small');
       paragraph(detail,token.text+(tags?' · '+tags:''),'tray-form');
       if(!token.lemmas.length){paragraph(detail,'No lemma number is recorded here.');return}
       var status=paragraph(detail,'Looking up the entry…','small');
       loadJSON('/research/strongs-'+(nt?'greek':'hebrew')+'.json').then(function(dict){
        if(id!==lookup||ticket!==sourceRequest)return;
        status.remove();
        token.lemmas.forEach(function(k){
         var def=dict[k];if(!def){paragraph(detail,k+' · No entry in this edition.');return}
         paragraph(detail,[k,def.lemma,def.translit||def.xlit].filter(Boolean).join(' · '),'tray-form');
         if(def.strongs_def)paragraph(detail,def.strongs_def.trim());
         if(def.kjv_def)paragraph(detail,'KJV renderings · '+def.kjv_def,'small')
        })
       }).catch(function(){status.textContent='Could not open the dictionary. Choose the word to try again.'})
      });
      if(languageCode)item.lang=languageCode;
      item.setAttribute('aria-pressed','false');words.appendChild(item);words.appendChild(document.createTextNode(' '))
     });
     block.appendChild(words);block.appendChild(detail)
    });label()
   })
  }).catch(missing)
 }
 function refresh(){
  var data=entries()||{};buttons.forEach(function(button,n){identify(n,data[prefix+n])});
  if(!selected||unsaved)return;
  var entry=data[prefix+selected];
  if(snapshot!==JSON.stringify(entry||{})){
   note.value=entry&&entry.note||'';update(entry);state.textContent='Updated from the saved notebook.'
  }
 }
 var retry=make('button','Retry save');retry.id='retry-note';retry.type='button';retry.hidden=true;
 state.parentNode.insertBefore(retry,state.nextSibling);retry.onclick=function(){save(false)};
 note.oninput=function(){save(false)};
 bookmark.onclick=function(){save(true)};
 by('close-margin').onclick=dismiss;
 panel.onkeydown=function(e){if(!panel.showModal&&e.key==='Escape')dismiss()};
 // Show a small, north-up locator from the local atlas, retaining alternative
 // identifications. The atlas record carries the evidence for each estimate.
 function drawPlaces(holder,places,land){
  var coords=[];
  places.forEach(function(p,i){p.coordinates.forEach(function(pair){coords.push([pair[0],pair[1],i])})});
  if(!coords.length)return;
  var xs=coords.map(function(q){return q[0]}),ys=coords.map(function(q){return q[1]}),
      west=Math.min.apply(null,xs),east=Math.max.apply(null,xs),north=Math.max.apply(null,ys),south=Math.min.apply(null,ys),
      mid=(north+south)/2,adj=Math.cos(mid*Math.PI/180),scale=Math.min(400/Math.max(9,(east-west)*adj),204/Math.max(5,north-south));
  function x(lon){return Math.round((220+(lon-(west+east)/2)*scale*adj)*10)/10}
  function y(lat){return Math.round((122+(mid-lat)*scale)*10)/10}
  function shape(tag,attrs,parent){
   var n=document.createElementNS('http://www.w3.org/2000/svg',tag);
   Object.keys(attrs).forEach(function(k){n.setAttribute(k,String(attrs[k]))});
   parent.appendChild(n);return n
  }
  var svg=shape('svg',{viewBox:'0 0 440 244',role:'img','aria-label':'Locations for '+heading+selected+'. North at top. Numbers correspond to the list below.'},holder);
  var coast='';
  land.features.forEach(function(f){
   if(f.geometry.type!=='MultiPolygon')return;
   f.geometry.coordinates.forEach(function(poly){
    poly.forEach(function(ring){
     coast+='M'+ring.map(function(p){return x(p[0])+','+y(p[1])}).join('L')+'Z'
    })
   })
  });
  shape('path',{d:coast,fill:'#eee2bd',stroke:'#987e50','stroke-width':1,'fill-rule':'evenodd'},svg);
  var used=[],taken={};
  coords.forEach(function(q){
   var dot={cx:x(q[0]),cy:y(q[1]),r:4,stroke:'#fff9e8',fill:'#772e22','stroke-width':1.2};
   used.push([dot.cx,dot.cy,16]);shape('circle',dot,svg)
  });
  coords.forEach(function(q){
   if(taken[q[2]])return;
   taken[q[2]]=true;
   var a=x(q[0]),b=y(q[1]),u,v;
   for(var i=0;i<70;i++){
    var rad=18+Math.floor(i/8)*13,angle=i*Math.PI/4-Math.PI/4;
    u=a+Math.cos(angle)*rad;v=b+Math.sin(angle)*rad;
    if(u>=13&&u<=427&&v>=13&&v<=231&&used.every(function(other){return Math.hypot(other[0]-u,other[1]-v)>other[2]}))break
   }
   used.push([u,v,25]);
   shape('line',{x1:a,y1:b,x2:u,y2:v,stroke:'#772e22'},svg);
   shape('circle',{cx:u,cy:v,r:11,fill:'#702b20'},svg);
   shape('text',{x:u,y:v+5,fill:'#fff9eb','font-size':15,'text-anchor':'middle'},svg).textContent=q[2]+1
  })
 }
 function atlas(){
  var n=selected,locations=by('verse-places'),key='KJV.'+('0'+(+b+1)).slice(-2)+'.'+('00'+c).slice(-3)+'.'+('00'+n).slice(-3);
  locations.hidden=true;locations.textContent='';
  loadJSON('/research/atlas/verse-map.json').then(function(index){
   if(!index[key]||n!==selected)return;
   return loadJSON('/research/atlas/compact.json').then(function(all){
    if(n!==selected||locations.firstChild)return;
    var places=all.filter(function(p){return index[key].indexOf(p.id)>=0});
    if(!places.length)return;
    var summary=make('summary','Places in this verse · '+places.length),map=make('div',''),list=make('ol','');
    locations.appendChild(summary);locations.appendChild(map);locations.appendChild(list);
    places.forEach(function(p){
     var name=p.name.replace(/ [0-9]+$/,'');
     if(places.some(function(other){return p!==other&&other.name.replace(/ [0-9]+$/,'')===name}))name=p.name;
     var line=make('li',''),place=link(name,'/atlas/'+p.id);place.title=p.name;line.appendChild(place);
     line.appendChild(make('small',' · '+p.certainty));list.appendChild(line)
    });
    paragraph(locations,'Numbers identify places in the list. A place can have several proposed locations. Points represent possible locations, including for regions.','small');
    var source=paragraph(locations,'','small');
    source.appendChild(link('OpenBible.info · CC BY 4.0 · Natural Earth coastlines','/research/atlas/README.md'));
    locations.hidden=false;
    locations.ontoggle=function(){
     if(!locations.open||map.firstChild)return;
     map.textContent='Locating places…';
     loadJSON('/research/atlas/land-compact.json').then(function(land){map.textContent='';drawPlaces(map,places,land)})
      .catch(function(){map.textContent='The map is unavailable. Select a place below to see its atlas entry.'})
    }
   })
  }).catch(function(){/* Reading and notes work independently of the atlas. */})
 }
 function libraryReadings(){
  Array.prototype.forEach.call(collection.querySelectorAll('.cite-volume'),function(li){
   var a=li.querySelector('a');
   cite(a,li.querySelector('small').textContent+', '+a.textContent+' · '+a.hash.slice(1))
  });
  Array.prototype.forEach.call(collection.querySelectorAll('a.cite-context'),function(a){cite(a,a.textContent)});
  Array.prototype.forEach.call(collection.querySelectorAll('details[data-volume-id]'),function(item){
   var pg=item.getAttribute('data-volume-id'),anchor=item.getAttribute('data-paragraph'),body=item.querySelector('p');
   if(!/^pg-\d+$/.test(pg)||!/^p-\d+$/.test(anchor))return;
   var loading=false,loaded=false;
   item.ontoggle=function(){
    if(loaded||loading||!item.open)return;
    loading=true;body.textContent='Opening this paragraph…';
    loadJSON('/research/library/chunks/'+pg+'/index.json').then(function(index){
     var pos=index.anchors[anchor],file=index.chunks[Math.floor(pos/index.pageSize)];
     if(!Number.isInteger(pos)||!file||file.indexOf('library/chunks/'+pg+'/')!==0||!/^[0-9]+\.json$/.test(file.split('/').pop()))throw Error();
     return loadJSON('/research/'+file).then(function(rows){
      var row=rows[pos%index.pageSize];
      if(!row||row.id!==anchor||typeof row.text!=='string')throw Error();
      body.textContent=row.text;loaded=true
     })
    }).catch(function(){
     body.textContent='This paragraph could not be opened here. Follow the title above for the source record.'
    }).then(function(){loading=false})
   }
  })
 }
 function references(){
  var n=selected,x=new XMLHttpRequest();request=x;
  collection.textContent='Opening the references…';atlas();
  function error(){
   if(selected!==n)return;
   collection.textContent='Could not open the readings. ';
   var retryLink=make('button','Try again');retryLink.type='button';
   retryLink.onclick=function(){collection.textContent='';references()};
   collection.appendChild(retryLink)
  }
  x.open('GET','/margin/'+id+'/'+c+'/'+n,true);x.timeout=12000;
  x.onerror=x.ontimeout=error;
  x.onload=function(){
   if(selected!==n)return;
   if(x.status!==200||x.responseText.indexOf('href="/scripture/'+id+'/'+c+'/'+n+'"')<0){error();return}
   // Same-origin, server-rendered references. No notebook input enters this HTML.
   collection.innerHTML=x.responseText;libraryReadings()
  };
  x.send()
 };
 var data=entries()||{};
 Array.prototype.forEach.call(article.querySelectorAll('p[id]'),function(row){
  var n=Number(row.id.slice(1)),sup=row.querySelector('sup'),button=make('button',String(n));
  texts[n]=row.textContent.slice(sup.textContent.length);
  button.type='button';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','margin');
  button.onclick=function(){open(n,false)};
  var walk=document.createTreeWalker(row,NodeFilter.SHOW_TEXT),nodes=[],node,pos=0;
  while((node=walk.nextNode()))if(!sup.contains(node))nodes.push(node);
  nodes.forEach(function(t){
   var f=document.createDocumentFragment(),parts=t.data.split(/([A-Za-z0-9]+(?:[’'-][A-Za-z0-9]+)*)/g);
   parts.forEach(function(token,j){
    if(!token)return;
    if(j%2===0){f.appendChild(document.createTextNode(token));return}
    var word=make('span',token);word.setAttribute('data-word',String(pos++));f.appendChild(word)
   });
   t.parentNode.replaceChild(f,t)
  });
  row.addEventListener('click',function(e){
   var target=e.target.closest('[data-word]'),range=window.getSelection();
   if(!target||range&&!range.isCollapsed)return;
   open(n,false,+target.getAttribute('data-word'))
  });
  buttons[n]=button;identify(n,data[prefix+n]);sup.textContent='';sup.appendChild(button);
 });
 by('margin-help').hidden=false;
 function follow(){
  if(location.hash==='#alphabet'&&by('alphabet'))by('alphabet').open=true;
  var watch=location.hash.match(/^#watch-v([1-9]\d{0,2})$/);
  if(watch&&buttons[+watch[1]]){
   if(selected!==+watch[1])open(+watch[1],'watch');else show('watch');
   return
  }
  var m=location.hash.match(/^#note-v([1-9]\d{0,2})$/);
  if(!m||!buttons[+m[1]])return;
  if(selected!==+m[1])open(+m[1],false);
  by('v'+m[1]).scrollIntoView()
 }
 document.querySelectorAll('a[href^="#watch-v"]').forEach(function(a){
  a.addEventListener('click',function(e){
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();open(+a.hash.slice(8),'watch')
  })
 });
 follow();window.addEventListener('hashchange',follow);
 window.addEventListener('pageshow',function(e){if(e.persisted)refresh()});
 window.addEventListener('storage',function(e){if(e.key===storage||e.key===null)refresh()});
 window.addEventListener('beforeunload',function(e){if(unsaved){e.preventDefault();e.returnValue=''}})
})();
