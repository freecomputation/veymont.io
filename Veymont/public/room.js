/* Legacy browsers need a catch binding. */
/* eslint @typescript-eslint/no-unused-vars: ["error", {"caughtErrors": "none"}] */
(function(){
 'use strict';
 function by(id){return document.getElementById(id)}
 var recording=by('sermon-audio'),publisher=by('publisher-player');
 if(publisher){
  var player=publisher.querySelector('iframe');
  var playerURL=player.getAttribute('data-player-src')||player.getAttribute('src');
  // Keep the publisher identity available while its closed frame is unloaded.
  if(playerURL)player.setAttribute('data-player-src',playerURL);
  function togglePlayer(){
   if(publisher.open){
    if(recording)recording.pause();
    if(playerURL&&!player.hasAttribute('src'))player.setAttribute('src',playerURL);
   }else player.removeAttribute('src');
  }
  publisher.addEventListener('toggle',togglePlayer);
  togglePlayer();
 }
 if(recording&&publisher){
  var status=by('sermon-status');
  function trouble(){
   status.textContent='Audio did not load. Try the player below or open the recording at SermonAudio.';
   status.hidden=false;
  }
  recording.addEventListener('error',trouble);
  var sources=recording.querySelectorAll('source');
  sources[sources.length-1].addEventListener('error',trouble);
  recording.addEventListener('playing',function(){
   status.hidden=true;
   if(publisher.open)publisher.open=false;
  });
  if(recording.error)trouble();
 }
 var guide=by('print-guide');
 if(guide&&typeof window.print==='function'){
  guide.hidden=false;
  guide.onclick=function(){window.print()};
 }
 function sceneMatches(item,term){
  var ref=term.match(/^([1-3]?\s*[a-z ]+?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  if(!ref)return (item.textContent+' '+item.dataset.topics).toLowerCase().includes(term);
  var book=ref[1].trim().replace(/\s+/g,'-').replace(/^psalm$/,'psalms');
  var start=Number(ref[3]),end=Number(ref[4]||ref[3]);
  return item.dataset.passages.split(' ').some(function(key){
   var parts=key.split('/'),range=parts[2].split('-').map(Number);
   return book===parts[0]&&+ref[2]===+parts[1]&&(!ref[3]||start>0&&end>=start&&end>=range[0]&&start<=(range[1]||range[0]));
  });
 }
 var sceneQuery=by('scene-query');
 if(sceneQuery){
  var sets=Array.from(by('scenes').querySelectorAll('details')).map(function(el){
   return {el:el,items:Array.from(el.querySelectorAll('li')),opened:el.open}
  }),filtering=false;
  by('scene-search').hidden=false;
  sceneQuery.oninput=function(){
   var term=sceneQuery.value.trim().toLowerCase(),total=0;
   sets.forEach(function(group){
    if(!filtering)group.opened=group.el.open;
    var n=0;
    group.items.forEach(function(row){
     row.hidden=!!term&&!sceneMatches(row,term);
     if(!row.hidden)n++;
    });
    total+=n;
    group.el.hidden=!n;
    group.el.open=term?!!n:group.opened;
   });
   filtering=!!term;
   by('scene-count').textContent=!term?'':total?total+(total===1?' scene':' scenes'):'No matching scene. Try a subject or a shorter reference.';
  };
  sceneQuery.oninput();
 }
 var returnLinks=by('vm-recording-return');
 if(returnLinks){
  var readingFromLink=function(){
   var ref=location.hash.match(/^#reading\/((?:[1-3]-)?[a-z]+(?:-[a-z]+)*)\/([1-9]\d{0,2})\/([1-9]\d{0,2}(?:-[1-9]\d{0,2})?)$/);
   returnLinks.hidden=!ref;
   if(!ref)return;
   var verse=ref[3],path=ref[1]+'/'+ref[2],back=returnLinks.querySelector('[data-back-text]');
   var name=(ref[1]==='psalms'?'psalm':ref[1]).split('-').map(function(s){return s==='of'?s:s[0].toUpperCase()+s.slice(1)}).join(' ');
   back.href='/bible/'+path+'#v'+verse;
   back.textContent='Return to '+name+' '+ref[2]+':'+verse.replace('-','–');
   returnLinks.querySelector('[data-back-guide]').href='/watch/passages#'+path+'/'+verse;
  };
  window.addEventListener('hashchange',readingFromLink);
  readingFromLink();
 }
 function get(key){try{return localStorage.getItem('vm-'+key)}catch(e){return null}}
 function save(key,value){try{localStorage.setItem('vm-'+key,value)}catch(e){/* preferences are optional */}}
 var prefs=by('reader-prefs'),size=Number(get('type'))||21,red=get('red')!=='no';
 function appearance(){
  document.body.classList.toggle('black-ink',!red);
  if(!prefs)return;
  by('red-type').checked=red;
  size=Math.min(32,Math.max(16,size));
  by('smaller').disabled=size<=16;
  by('larger').disabled=size>=32;
  by('scripture').style.fontSize=size+'px';
 }
 appearance();
 if(prefs){
  prefs.hidden=false;
  var pageStyle=by('page-style'),options=by('style-options'),views=['quiet','night','wide','simple'];
  function toggle(show){
   pageStyle.setAttribute('aria-expanded',String(show));options.hidden=!show;
   if(!show)pageStyle.focus()
  }
  pageStyle.onclick=function(){toggle(options.hidden)};
  by('done-view').onclick=function(){toggle(false)};
  options.onkeydown=function(e){if(e.key==='Escape')toggle(false)};
  views.forEach(function(name){
   var input=by(name+'-view');
   input.checked=get(name)==='yes';
   document.body.classList.toggle(name+'-view',input.checked);
   input.onchange=function(){
    document.body.classList.toggle(name+'-view',input.checked);
    save(name,input.checked?'yes':'no')
   }
  });
  by('reset-view').onclick=function(){
   views.forEach(function(name){
    var box=by(name+'-view');box.checked=false;box.onchange()
   });
   size=21;red=true;appearance();save('type',size);save('red','yes')
  };

  by('red-type').onchange=function(){red=this.checked;appearance();save('red',red?'yes':'no')};
  by('smaller').onclick=function(){size-=2;appearance();save('type',size)};
  by('larger').onclick=function(){size+=2;appearance();save('type',size)};
 }
 var form=by('passage');
 if(form){
  form.hidden=false;
  form.onsubmit=function(e){
   e.preventDefault();
   var m=by('reference').value.toLowerCase().trim().match(/^([1-3]?\s*[a-z. ]+?)(?:\s*(\d{1,3})(?:\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?)?)?$/);
   var names=document.querySelectorAll('[data-chapters]'),match=[];
   if(m){
    var name=m[1].replace(/[. ]/g,'');
    if(name==='psalm')name='psalms';
    if(name==='song')name='songofsolomon';
    for(var i=0;i<names.length;i++){
     var label=names[i].firstChild.textContent.toLowerCase().replace(/ /g,'');
     if(label===name){match=[names[i]];break}
     if(label.indexOf(name)===0)match.push(names[i]);
    }
   }
   if(match.length!==1){by('ref-error').textContent='Try the full name of a book, as in 1 John 4:8.';return}
   var link=match[0],max=+link.getAttribute('data-chapters');
   if((m[2]&&(+m[2]<1||+m[2]>max))||(m[3]&&(+m[3]<1||+m[3]>176))){by('ref-error').textContent='Check your reference. This book has '+max+' chapter'+(max===1?'':'s')+'.';return}
   if(m[4]&&(+m[4]<+m[3]||+m[4]>176)){by('ref-error').textContent='Check the verse range. Put the earlier verse first.';return}
   location.href=link.href+(m[2]?'/'+Number(m[2]):'')+(m[3]?'#v'+Number(m[3]):'')+(+m[4]>+m[3]?'-'+Number(m[4]):'');
  };
 }
 if(by('missing-verse')&&/^#v\d+$/.test(location.hash)&&!by(location.hash.slice(1))){
  by('missing-verse').hidden=false;
 }
 if(by('filters')){
  by('filters').hidden=false;
  var shelves=Array.from(document.querySelectorAll('[data-shelf]'));
  var clearBooks=by('clear-volumes'),queryBooks=by('search-books'),subjectBooks=by('choose-shelf');
  var savedOpen=null;
  function filter(){
   var query=queryBooks.value.toLowerCase().trim(),q=query.split(/\s+/),s=subjectBooks.value;
   var active=!!(query||s),count=0;
   if(active&&!savedOpen)savedOpen=shelves.map(function(row){return row.open});
   shelves.forEach(function(group,i){
    var rows=group.querySelectorAll('a'),subtotal=0;
    var name=group.querySelector('summary span').textContent.toLowerCase();
    rows.forEach(function(link){
     var hay=link.textContent.toLowerCase()+' '+name;
     var show=(!s||s===String(i))&&q.every(function(w){return hay.includes(w)});
     link.hidden=!show;
     if(show)subtotal++;
    });
    count+=subtotal;group.hidden=!subtotal;
    group.querySelector('summary small').textContent=subtotal+(subtotal===1?' work':' works');
    if(active)group.open=!!subtotal;
    else if(savedOpen)group.open=savedOpen[i];
   });
   if(!active)savedOpen=null;
   clearBooks.hidden=!active;
   by('found').textContent=count?count+(count===1?' work':' works'):'No matches. Try a surname or another subject.';
  }
  clearBooks.onclick=function(){queryBooks.value=subjectBooks.value='';filter();queryBooks.focus()};
  subjectBooks.onchange=queryBooks.oninput=filter;
  filter();
 }

})();

(function(){
 'use strict';
 var key='veymont-study-location',valid=/^\/courses\/([a-z0-9-]+)\/([1-9]\d{0,2}|paper)$/;
 function get(id){return document.getElementById(id)}
 var step=get('progression'),home=get('home-study'),resume=get('last-study'),
     picker=get('course-picker'),book=get('course-book'),chapter=get('course-chapter');
 var section=get('course-part'),closeLink=get('last-close'),closeKey='veymont-close-location',
     closeURL=/^\/close-reading\/([a-z0-9-]+)\/([1-9]\d{0,2})(?:\/([1-4]))?$/;
 if(closeURL.test(location.pathname)){
  try{localStorage.setItem(closeKey,JSON.stringify(location.pathname))}catch(e){/* optional */}
 }
 if(!step&&!picker&&!resume&&!home)return;
 function remember(next){
  if(!step)return;
  var url=location.pathname.replace(/\/$/,''),name=step.getAttribute('data-resume-title');
  if(next&&valid.test(step.getAttribute('data-follow-url'))){
   url=step.getAttribute('data-follow-url');name=step.getAttribute('data-follow-title')
  }
  if(!valid.test(url)||!name)return;
  try{localStorage.setItem(key,JSON.stringify({name:name,url:url}))}catch(e){/* reading works without storage */}
 }
 function last(){
  try{
   var s=JSON.parse(localStorage.getItem(key));
   if(s&&typeof s.url==='string'&&valid.test(s.url)&&typeof s.name==='string'&&s.name.length<=120)return s
  }catch(e){/* no saved place */}
 }
 function chapters(){
  chapter.textContent='';
  var count=Number(book.options[book.selectedIndex].getAttribute('data-count'));
  for(var i=1;i<=count;i++)chapter.add(new Option(String(i),String(i)));
  if(!section)chapter.add(new Option('Final paper','paper'))
 }
 if(picker){
  book.onchange=chapters;
  picker.onsubmit=function(e){
   var path=(section?'/close-reading/':'/courses/')+book.value+'/'+chapter.value;
   if(section&&section.value)path+='/'+section.value;
   e.preventDefault();
   if((section?closeURL:valid).test(path))location.href=new URL(path,location.origin).href
  };
  var previous=last(),m=previous&&previous.url.match(valid),recent;
  if(section){
   try{recent=JSON.parse(localStorage.getItem(closeKey))}catch(e){/* optional */}
   m=typeof recent==='string'&&recent.match(closeURL)
  }
  if(m){book.value=m[1];if(book.selectedIndex<0)book.selectedIndex=0}
  chapters();
  if(m&&book.value===m[1]){chapter.value=m[2];if(chapter.selectedIndex<0)chapter.selectedIndex=0}
  if(section&&m&&book.value===m[1]&&chapter.value===m[2]){
   section.value=m[3]||'';
   closeLink.href=recent;closeLink.hidden=false;
   closeLink.textContent='Resume · '+book.options[book.selectedIndex].text+' '+chapter.value+' · '+section.options[section.selectedIndex].text
  }
  picker.hidden=false
 }
 function refresh(){
  var s=last();
  if(!s)return;
  if(resume){resume.href=s.url;resume.textContent='Resume · '+s.name;resume.hidden=false}
  if(home){
   home.href=s.url;home.lastChild.nodeValue='Resume study';
   home.setAttribute('aria-label','Resume study · '+s.name);home.title=s.name
  }
 }
 if(step){window.rememberStudy=remember;remember(false)}
 else{refresh();window.addEventListener('pageshow',refresh)}
})();

// Keep the normal verse anchor for browsers without scripting. A linked
// range can be highlighted as a unit in the full chapter.
(function(){
 'use strict';
 function enhance(root){
  Array.prototype.forEach.call(root.querySelectorAll('a[href^="/bible/"]'),function(a){
   var range=a.textContent.trim().match(/:(\d+)[–-](\d+)$/);
   if(range&&a.hash==='#v'+range[1]&&+range[2]>+range[1])a.hash+='-'+range[2]
  })
 }
 enhance(document);
 var chapter=document.getElementById('chapter');
 if(!chapter)return;
 var prepare=document.querySelector('.annotations a[href^="/sermons#text-"]'),base=prepare&&prepare.getAttribute('href');
 var links=document.getElementById('margin-passages');
 if(links&&window.MutationObserver)new MutationObserver(function(){enhance(links)}).observe(links,{childList:true});
 function visit(){
  var hit=location.hash.match(/^#v([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?$/);
  var lines=document.querySelectorAll('#scripture>p[id]');
  Array.prototype.forEach.call(lines,function(line){line.classList.remove('passage-mark')});
  var missing=document.getElementById('missing-verse');
  if(missing)missing.hidden=true;
  if(prepare)prepare.href=base;
  if(!hit)return;
  var a=+hit[1],z=+(hit[2]||a);
  if(z<a||z>lines.length){if(missing)missing.hidden=false;return}
  if(prepare)prepare.href=base+'-v'+a+(z>a?'-'+z:'');
  if(z>a){
   for(var i=a;i<=z;i++)document.getElementById('v'+i).classList.add('passage-mark');
   document.getElementById('v'+a).scrollIntoView({block:'start'})
  }
  try{
   localStorage.setItem('veymont-chapter',JSON.stringify({url:location.pathname,name:chapter.textContent,verse:a,last:z}))
  }catch(e){}
 }
 window.addEventListener('DOMContentLoaded',visit);window.addEventListener('hashchange',visit)
})();

// Keep a reader's place while checking the text behind a teaching point.
// The underlying links still open the Bible without JavaScript.
(function(){
 'use strict';
 function by(id){return document.getElementById(id)}
 var dialog=by('citation');
 if(!dialog||!dialog.showModal||!window.fetch)return;
 var lines=by('citation-lines'),status=by('citation-status'),ticket=0;
 by('citation-close').onclick=function(){dialog.close()};
 dialog.onclose=function(){
  ticket++;document.documentElement.classList.remove('tray-open');
  lines.textContent='';status.textContent=''
 };
 dialog.onclick=function(e){
  if(e.target!==dialog)return;
  var b=dialog.getBoundingClientRect();
  if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)dialog.close()
 };
 function writeVerse(row,n){
  var p=document.createElement('p'),number=document.createElement('sup'),pos=0;
  number.textContent=n+' ';p.appendChild(number);
  row[1].forEach(function(span){
   p.appendChild(document.createTextNode(row[0].slice(pos,span[0])));
   var red=document.createElement('b');red.className='christ';
   red.textContent=row[0].slice(span[0],span[1]);p.appendChild(red);pos=span[1]
  });
  p.appendChild(document.createTextNode(row[0].slice(pos)));lines.appendChild(p)
 }
 var selector='a.citation,.further-refs a,.pastoral a,.comparison a';
 Array.prototype.forEach.call(document.querySelectorAll(selector),function(a){
  // Setting the hash of a range above can make a relative href absolute.
  if(a.origin!==location.origin)return;
  var m=(a.pathname+a.hash).match(/^\/bible\/([a-z0-9-]+)\/(\d+)(?:#v(\d+)(?:-(\d+))?)?$/);
  if(!m)return;
  a.setAttribute('aria-haspopup','dialog');
  a.addEventListener('click',function(e){
   if(e.defaultPrevented||e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();
   var request=++ticket,first=+m[3]||1;
   by('citation-name').textContent=a.textContent.trim();
   by('citation-reader').href=a.href;
   by('citation-sermon').href='/sermons#text-'+m[1]+'-'+m[2]+(m[3]?'-v'+m[3]+(m[4]?'-'+m[4]:''):'');
   lines.textContent='';status.textContent='Opening the passage…';
   dialog.hidden=false;
   try{dialog.showModal()}catch(error){dialog.hidden=true;location.assign(a.href);return}
   document.documentElement.classList.add('tray-open');
   by('citation-page').scrollTop=0;
   fetch('/sermons/text/'+m[1]+'/'+m[2]).then(function(response){
    if(!response.ok)throw Error();
    return response.json()
   }).then(function(data){
    if(ticket!==request||!dialog.open)return;
    var last=+m[4]||+m[3]||data.chapter.length;
    if(first>last||last>data.chapter.length){status.textContent='Check the reference. This chapter has '+data.chapter.length+' verses.';return}
    if(data.heading){
     var heading=document.createElement('p');heading.className='psalm-heading';heading.textContent=data.heading;
     lines.appendChild(heading)
    }
    for(var n=first;n<=last;n++)writeVerse(data.chapter[n-1],n);
    status.textContent=''
   }).catch(function(){
    if(ticket===request&&dialog.open)status.textContent='Could not open this passage here. Try the link to the Bible above.'
   })
  })
 })
})();

// On touch screens the reader opens the actual download link. An IndexedDB
// read can outlive Safari's user activation, so don't simulate a second tap.
(function(){
 'use strict';
 if(!(window.navigator&&window.navigator.maxTouchPoints>0)&&
    !('ontouchstart' in window)&&!(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches))return;
 var active=null,revision=0;
 function detach(){
  active.wrapper.remove();
  active.link.removeAttribute('href');
  active.link.onclick=null
 }
 function clear(){
  revision++;
  if(!active)return;
  var url=active.url;
  clearTimeout(active.timer);
  detach();
  active=null;
  URL.revokeObjectURL(url)
 }
 function offer(button,blob,name,label,requested){
  clear();
  var wrapper=document.createElement('span'),link=document.createElement('a');
  wrapper.className='file-ready';
  link.textContent='Tap to download '+label;
  link.download=name;link.target='_blank';link.rel='noopener noreferrer';
  wrapper.appendChild(link);
  var url=URL.createObjectURL(blob);
  active={wrapper:wrapper,link:link,url:url,timer:setTimeout(clear,300000)};
  try{
   link.href=url;
   link.onclick=function(event){
    // Let the native link run first. Preparing a safety copy alone must
    // never unlock a replacement, nor may a cancelled or stale click.
    if(event.isTrusted===false)return;
    setTimeout(function(){
     if(event.defaultPrevented||!active||active.link!==link||!link.onclick)return;
     clearTimeout(active.timer);
     detach();
     // Leave the URL available briefly while Safari starts the download.
     active.timer=setTimeout(clear,30000);
     if(requested)requested()
    },0)
   };
   button.insertAdjacentElement('afterend',wrapper);
   link.focus()
  }catch(e){clear();throw e}
 }
 // Ignore a pending snapshot if another action or edit supersedes it.
 offer.begin=function(){
  clear();
  var token=revision;
  return function(){return token===revision}
 };
 offer.clear=clear;
 document.addEventListener('click',function(e){if(!active||e.target!==active.link)clear()},true);
 ['input','change','submit'].forEach(function(name){document.addEventListener(name,clear,true)});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')clear()},true);
 ['pagehide','hashchange','popstate','beforeprint','storage'].forEach(function(name){window.addEventListener(name,clear)});
 window.offerLocalFile=offer
})();

// Each directory remains fully usable as a list without scripting.
(function(){
 var by=function(id){return document.getElementById(id)};
 var menu=by('vm-explore');
 if(menu?.addEventListener)menu.addEventListener('click',function(e){
  if(e.target.closest('a')&&menu.hidePopover)menu.hidePopover();
 });
 function words(s){return s.toLowerCase().replace(/[’'.]/g,'').replace(/\s+/g,' ').trim()}
 function directory(field,selector,entry,controls,status,category){
  if(!field?.addEventListener)return;
  var sections=Array.from(document.querySelectorAll(selector)).map(function(section){
   var heading=section.querySelector('h2').textContent;
   return {node:section,name:heading,items:Array.from(section.querySelectorAll(entry)).map(function(item){
    return {node:item,passages:words(item.dataset.readings||'').split('|'),text:words(heading+' '+item.textContent+' '+item.textContent.replace(/([A-Z])\.\s*(?=[A-Z]\.)/g,'$1')+' '+(item.dataset.terms||''))};
   })};
  });
  function filter(){
   var query=words(field.value).split(' '),total=0;
   var ref=category&&words(field.value).match(/^((?:[123] )?[a-z ]+?)\s+(\d+)(?:\s*:\s*(\d+)(?:[-–](\d+))?)?$/);
   function matches(item){
    if(ref&&(+ref[2]<1||ref[3]&&(+ref[3]<1||+ref[4]<+ref[3])))return false;
    if(!ref)return query.every(function(part){return item.text.includes(part)});
    return item.passages.some(function(text){
     var part=text.match(/^(.+) (\d+)(?::(\d+)(?:[-–](\d+))?)?$/);
     if(!part||part[1]!==ref[1].replace(/^psalms$/,'psalm')||+part[2]!==+ref[2])return false;
     return !ref[3]||!part[3]||(+ref[3]<=+(part[4]||part[3])&&+(ref[4]||ref[3])>=+part[3])
    })
   }
   sections.forEach(function(group){
    var visible=0;
    group.items.forEach(function(item){
     item.node.hidden=!!(category&&category.value&&group.name!==category.value)||!matches(item);
     if(!item.node.hidden)visible++;
    });
    group.node.hidden=!visible;
    total+=visible;
   });
   status.textContent=total?total+(total===1?' result':' results'):'No matches. Try a shorter search.';
  }
  document.querySelector(controls).hidden=false;
  field.addEventListener('input',filter);
  if(category){
   category.addEventListener('change',filter);
   by('teacher-clear').addEventListener('click',function(){
    field.value='';category.value='';filter();field.focus();
   });
  }
  filter();
 }
 directory(by('map-query'),'.vm-index section','a','.vm-map-search',by('map-count'));
 directory(by('teacher-query'),'.roster section','li','[data-roster-tools]',by('teacher-count'),by('teacher-group'));
})();
