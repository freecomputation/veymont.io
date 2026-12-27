/* The editor makes independent copies. Private questions never enter the draft. */
(function(){
 'use strict';
 function by(id){return document.getElementById(id)}
 function el(tag,txt,cls){
  var node=document.createElement(tag);node.textContent=txt||'';if(cls)node.className=cls;return node
 }
 var desk=by('sermon-desk'),store=window.preachingNotes;
 if(!desk||!store)return;
 var books=JSON.parse(desk.getAttribute('data-canon')),state=by('sermon-state'),menu=by('manuscripts'),
     panel=by('s-points'),results=by('s-sources'),query=by('s-search'),paper=by('s-paper'),
     id='',date=0,entries={},sources=[],draft,mode='edit',writing=false,dirty=false,unavailable=false,
     fields=['title','passage','claim','appeal'];
 function citationName(book){return book[0]==='psalms'?'Psalm':book[1]}
 function passage(value){
  var m=value.trim().replace(/\s+/g,' ').match(/^((?:[1-3] )?[a-z ]+) ([1-9]\d{0,2})(?:\s*:\s*([1-9]\d{0,2})(?:\s*[-–—]\s*([1-9]\d{0,2}))?)?$/i);
  if(!m)return null;
  var name=m[1].toLowerCase().replace(/^psalm$/,'psalms');
  var book=books.find(function(b){return b[1].toLowerCase()===name});
  if(!book||+m[2]>book[2]||m[4]&&+m[4]<+m[3])return null;
  var ref=citationName(book)+' '+m[2]+(m[3]?':'+m[3]+(m[4]?'–'+m[4]:''):'');
  var slug=book[0]+'/'+m[2];
  return {path:'/sermons/text/'+slug,ref:ref,first:+m[3]||1,last:+m[4]||+m[3]||0,
   href:'/bible/'+slug+(m[3]?'#v'+m[3]+(m[4]?'-'+m[4]:''):'')}
 }
 var chapters=Object.create(null);
 function readBeside(container,input,point){
  var section=el('details','','sermon-text'),summary=el('summary','Read the passage here'),body=el('div');
  section.appendChild(summary);section.appendChild(body);container.appendChild(section);
  function reset(){section.open=false;body.textContent=''}
  input.addEventListener('input',reset);
  section.ontoggle=function(){
   if(!section.open)return;
   var selection=passage(input.value);
   body.textContent='';
   if(!selection){body.appendChild(el('p','Use one chapter or a verse range, such as 2 Kings 4 or John 3:14–17. Other sources can stay in the outline as written.','small'));return}
   var result=el('div','Opening the passage…');
   body.appendChild(result);
   if(!chapters[selection.path]){
    chapters[selection.path]=fetch(selection.path).then(function(response){
     if(!response.ok)throw Error();
     return response.json()
    }).catch(function(err){delete chapters[selection.path];throw err})
   }
   chapters[selection.path].then(function(data){
    var last=selection.last||data.chapter.length;
    if(last>data.chapter.length){result.textContent='Check the reference. This chapter has '+data.chapter.length+' verses.';return}
    result.textContent='';
    var anchor=el('a',selection.ref+' · KJV');
    anchor.href=selection.href;result.appendChild(anchor);
    if(data.heading)result.appendChild(el('p',data.heading,'psalm-heading'));
    var notes=data.stanzas||data.voices||data.pairs;
    if(data.pairs)notes=notes.filter(function(row){return row[4]<=last&&row[0]>=selection.first});
    if(notes&&notes.length){
     var context=el('details','','voice-note'),first=1;
     context.appendChild(el('summary',data.pairs?'Read these proverbs together':data.stanzas?'Stanzas and related psalms':data.bookName==='Ecclesiastes'?'Follow the question through the book':'Who is speaking here?'));
     notes.forEach(function(row){
      var a=Math.max(data.pairs?row[4]:first,selection.first),z=Math.min(row[0],last);
      first=row[0]+1;
      if(a>z)return;
      var item=el('p'),cross=el('a',(data.stanzas?'Psalm':data.bookName||(data.pairs?'Proverbs':'Job'))+' '+row[3].replace('-','–'));
      cross.href=passage(cross.textContent).href;
      var title=data.stanzas?row[4]+' · '+row[1]:(a===z?'Verse '+a:'Verses '+a+'–'+z)+' · '+row[1];
      item.appendChild(el('strong',title+' '));
      item.appendChild(document.createTextNode(row[2]+' '));
      item.appendChild(cross);context.appendChild(item)
     });
     result.appendChild(context)
    }
    var lines=el('div','','sermon-lines'),words=[];
    data.chapter.slice(selection.first-1,last).forEach(function(row,i){
     var verse=el('p'),n=i+selection.first,pos=0;
     verse.appendChild(el('sup',n+' '));
     row[1].forEach(function(span){
      verse.appendChild(document.createTextNode(row[0].slice(pos,span[0])));
      verse.appendChild(el('b',row[0].slice(span[0],span[1]),'christ'));pos=span[1]
     });
     verse.appendChild(document.createTextNode(row[0].slice(pos)));lines.appendChild(verse);
     words.push(n+' '+row[0])
    });
    result.appendChild(lines);
    if(data.teaching&&!point){
     var guides=el('p','For the whole chapter · ','small');
     [['group','Group handout'],['leader','Leader’s guide']].forEach(function(entry,i){
      var button=el('a',entry[1]);button.href=data.teaching+entry[0];button.download='';
      if(i)guides.appendChild(document.createTextNode(' · '));
      guides.appendChild(button)
     });
     result.appendChild(guides)
    }
    var copy=action(point?'Append to preaching notes':'Add passage to outline',function(){
     var quote=selection.ref+' · KJV\n'+words.join('\n');
     if(!point){
      if(draft.points.length===60){state.textContent='This draft is full. Use an existing point for the passage.';return}
      add({heading:'',ref:selection.ref,notes:quote,ask:''})
     }else{
      var next=point.notes+(point.notes.trim()?'\n\n':'')+quote;
      if(next.length>80000){copy.textContent='Choose a shorter range for this point.';return}
      point.notes=next;container.querySelector('textarea').value=next;changed()
     }
     copy.textContent='Added to the pulpit copy';copy.disabled=true
    });
    result.appendChild(copy)
   }).catch(function(){result.textContent='The passage could not be loaded. Close and reopen to try again. Your writing is unchanged.'})
  };
  return reset
 }
 var clearPassage=by('s-check')?readBeside(by('s-check'),by('s-passage')):function(){};
 function blank(){return {heading:'',ref:'',notes:'',ask:''}}
 function key(){return 'sermon-'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
 function clone(o){return JSON.parse(JSON.stringify(o))}
 function hasText(point){return (point.heading+point.ref+point.notes+point.ask).trim()}
 function readonlyLabel(n){return n.title||n.passage||'Untitled sermon'}
 function action(label,run){
  var b=el('button',label,'text-button');b.type='button';b.onclick=run;return b
 }
 function list(){
  menu.textContent='';
  menu.add(new Option('New manuscript',''));
  Object.keys(entries).filter(function(k){return k.indexOf('sermon-')===0&&entries[k].sermon})
   .sort(function(a,b){return entries[b].date-entries[a].date}).forEach(function(k){
    var row=entries[k];menu.add(new Option(readonlyLabel(row.sermon)+' · '+new Date(row.date).toLocaleDateString(),k))
   });
  menu.value=date?id:''
 }
 function sync(){
  if(writing||!dirty||unavailable)return;
  writing=true;dirty=false;
  var row={title:readonlyLabel(draft),href:'/sermons#'+id,body:[draft.passage,draft.claim].concat(draft.points.map(function(p){return p.heading||p.ref})).filter(Boolean).join(' · ')||'Sermon draft',
           later:'',verse:'',date:Math.max(Date.now(),date+1),sermon:clone(draft)};
  store.save(id,row,date,function(status){
   writing=false;
   if(status!=='saved'){
    dirty=true;state.textContent=status==='conflict'?'Another tab changed this draft. Save your version as a separate copy.':'Could not save this draft. Keep this page open and download your text.';
    state.appendChild(action('Save a separate copy',function(){id=key();date=0;unavailable=false;sync()}));return
   }
   entries[id]=row;date=row.date;
   if(dirty){sync();return}
   window.history.replaceState(null,'','#'+id);
   list();state.textContent='Saved in My Notebook on this device.'
  })
 }
 function paint(){
  var hand=mode==='handout',out=[],count=0;
  paper.className='sermon-paper '+(hand?'handout':mode);
  paper.textContent='';
  function line(tag,t,cls){
   if(!t||!t.trim())return;
   paper.appendChild(el(tag,t,cls));out.push(t)
  }
  line('p',hand?'Study handout':'Pulpit copy','eyebrow');
  line('h2',draft.title||draft.passage||'Untitled sermon');
  if(draft.title)line('p',draft.passage,'s-reference');
  line('p',draft.claim,'s-thesis');
  draft.points.forEach(function(point){
   if(!hasText(point)||hand&&!(point.heading+point.ref+point.ask).trim())return;
   count++;
   line('h3',count+'. '+(point.heading||point.ref||'For discussion'));
   if(point.heading)line('p',point.ref,'s-reference');
   if(!hand)line('p',point.notes);
   line('p',point.ask,'s-question');
   if(hand){paper.appendChild(el('div','','s-lines'));out.push('_____________________________________________')}
  });
  if(!hand)line('p',draft.appeal,'s-appeal');
  by('s-mode').textContent=hand?'Handout includes headings, references, the main thought and questions. Review these before sharing.':
   mode==='edit'?'Live preview below. Print and download use the pulpit copy.':'Full manuscript in large type, including your closing appeal.';
  return out.join('\n\n')
 }
 function changed(){
  dirty=true;state.textContent='Saving…';paint();sync()
 }
 function view(m,focus){
  mode=m;by('compose').hidden=m!=='edit';
  ['edit','pulpit','handout'].forEach(function(x){by('s-'+x).setAttribute('aria-pressed',String(x===m))});
  paint();
  if(focus){if(m==='edit')by('s-title').focus();else {paper.focus({preventScroll:true});by('s-mode').scrollIntoView({block:'center'})}}
 }
 function draw(focus){
  panel.textContent='';
  draft.points.forEach(function(point,i){
   var part=el('fieldset'),buttons=el('div','','s-buttons');
   part.appendChild(el('legend','Point '+(i+1)));
   function control(prop,title,max,rows,tip){
    var label=el('label',title),box=el(rows?'textarea':'input');
    if(rows){box.className='ruled';box.rows=rows}
    box.value=point[prop];box.maxLength=max;box.placeholder=tip;
    box.oninput=function(){point[prop]=box.value;changed()};
    label.appendChild(box);part.appendChild(label);
    if(prop==='ref'&&by('s-check'))readBeside(part,box,point)
   }
   control('heading','Heading',300,0,'A short title for this part');
   control('ref','Scripture or source',250,0,'Book, chapter and verses');
   control('notes','Preaching notes · pulpit only',80000,4,'Explain what you see in the passage.');
   control('ask','Question for the congregation',2400,2,'What should we consider together?');
   function move(n){draft.points.splice(i,1);draft.points.splice(n,0,point);draw(n);changed()}
   if(i>0)buttons.appendChild(action('Move up',function(){move(i-1)}));
   if(i+1<draft.points.length)buttons.appendChild(action('Move down',function(){move(i+1)}));
   buttons.appendChild(action('Remove point',function(){
    if(hasText(point)&&!window.confirm('Remove this point from the manuscript? Your original notebook entry will stay in place.'))return;
    draft.points.splice(i,1);draw();changed();by('add-point').focus()
   }));
   part.appendChild(buttons);panel.appendChild(part);
   if(i===focus)part.querySelector('input').focus()
  });
  by('add-point').disabled=draft.points.length>=60
 }
 function add(point){
  if(draft.points.length>=60){state.textContent='This manuscript has 60 points. Start a second manuscript to continue.';return}
  if(draft.points.length===1&&!hasText(draft.points[0])&&hasText(point))draft.points[0]=point;
  else draft.points.push(point);
  if(!draft.passage&&point.ref){clearPassage();draft.passage=point.ref.slice(0,200);by('s-passage').value=draft.passage}
  draw(draft.points.length-1);changed()
 }
 function load(k,passage){
  if(writing||dirty){menu.value=date?id:'';state.textContent='Keep this draft open until it is saved. Download your work if storage is unavailable.';return}
  var n=k&&entries[k];
  id=n?k:key();date=n?n.date:0;
  draft=n?clone(n.sermon):{title:'',claim:'',appeal:'',passage:passage||'',points:[blank()]};
  fields.forEach(function(f){by('s-'+f).value=draft[f]});
  clearPassage();list();draw();view('edit',false);
  state.textContent=n?'Opened a saved manuscript.':'Write to begin. This draft saves in your browser.';
  if(unavailable)state.textContent='Notebook unavailable. Download a copy before leaving.'
 }
 function refFor(n){
  var m=n.href.match(/^\/(?:courses|close-reading)\/([a-z0-9-]+)\/(\d+)/),b;
  if(m)b=books.find(function(x){return x[0]===m[1]});
  if(!b)return '';
  var vs=n.title.match(/^.+? [0-9]+:([0-9]+(?:[–-][0-9]+)?) · /);
  return citationName(b)+' '+m[2]+(n.verse?':'+n.verse:vs?':'+vs[1]:'')
 }
 function collect(){
  sources=[];
  Object.keys(entries).forEach(function(k){
   var n=entries[k];if(n.sermon||!n.body.trim())return;
   sources.push({key:k,title:n.title,ref:refFor(n),body:n.body,date:n.date})
  });
  try{
   var verses=JSON.parse(localStorage.getItem('veymont-entries')||'{}');
   Object.keys(verses).forEach(function(k){
    var nums=k.split(':'),b=books[+nums[0]],n=verses[k];if(!b||!n||!n.note&&!n.bookmark)return;
    var ref=citationName(b)+' '+nums[1]+':'+nums[2];
    sources.push({key:'verse-'+k,title:ref,ref:ref,body:String(n.note||n.text||''),date:Date.parse(n.updated)||0})
   });
   var j=JSON.parse(localStorage.getItem('veymont-journal')||'""');
   if(j)sources.push({key:'journal',title:'Commonplace book',ref:'',body:j,date:0});
   for(var i=1;i<=+document.body.getAttribute('data-count');i++){
    var answer=JSON.parse(localStorage.getItem('veymont-response-'+i)||'""');
    if(answer)sources.push({key:'lesson-'+i,title:'Seminar lesson '+i,ref:'',body:answer,date:0})
   }
  }catch(e){by('storage').hidden=false;by('storage').textContent=e && e.name==='SecurityError'?'This browser blocks local notes.':'Some local notes could not be opened.'}
  sources.sort(function(a,b){return b.date-a.date})
 }
 function search(limit){
  var phrase=query.value.toLowerCase().trim(),items=sources.filter(function(x){
   return (x.title+' '+x.ref+' '+x.body).toLowerCase().indexOf(phrase)>=0
  });
  results.textContent='';
  items.slice(0,limit).forEach(function(x){
   var article=el('article'),summary=el('p',x.body.slice(0,190)+(x.body.length>190?'…':''),'small');
   article.appendChild(el('strong',x.title));article.appendChild(summary);
   if(x.body.length>190)article.appendChild(action('Review full text',function(){summary.textContent=x.body;this.remove()}));
   if(x.body.length>80000)article.appendChild(el('p','Copy a shorter selection into the manuscript.','small'));
   else article.appendChild(action('Copy into outline',function(){add({heading:x.ref===x.title?'':x.title.replace(/^.+? [0-9]+(?::[0-9–-]+)? · /,''),ref:x.ref,notes:x.body,ask:''})}));
   results.appendChild(article)
  });
  if(!items.length)results.appendChild(el('p',phrase?'No matching writing. Try a shorter phrase.':'Your studies, margin notes and bookmarked verses appear here as you save them.','small'));
  if(items.length>limit)results.appendChild(action('Show more',function(){search(limit+10)}))
 }
 store.read(function(data){
  entries=data||{};unavailable=!data;collect();
  var hash=location.hash.slice(1),m=hash.match(/^text-([a-z0-9-]+?)-(\d+)(?:-v([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?)?$/);
  var b=m&&books.find(function(x){return x[0]===m[1]&&+m[2]>=1&&+m[2]<=x[2]&&(!m[4]||+m[4]>=+m[3])});
  var entry=sources.find(function(x){return 'from-'+x.key===hash});
  var text=b?citationName(b)+' '+m[2]+(m[3]?':'+m[3]+(+m[4]>+m[3]?'–'+m[4]:''):''):entry?entry.ref:'';
  var existing=/^sermon-[a-z0-9]{8,36}$/.test(hash)&&entries[hash]&&entries[hash].sermon?hash:'';
  desk.hidden=false;load(existing,text);
  if(entry||b){by('sources').open=true;query.value=text||(entry&&entry.title)||''}
  if(entry){sources.splice(sources.indexOf(entry),1);sources.unshift(entry)}
  if(!entry&&hash.indexOf('from-')===0)state.textContent='This study has no saved response yet. You can begin a sermon here.';
  if(!existing&&hash.indexOf('sermon-')===0)state.textContent='This manuscript could not be found in this browser. Check your notebook backup.';
  search(6);
  query.oninput=function(){search(6)};
  menu.onchange=function(){load(menu.value);if(!dirty&&!writing)history.replaceState(null,'',date?'#'+id:location.pathname)};
  by('new-draft').onclick=function(){load('');if(!dirty&&!writing){history.replaceState(null,'',location.pathname);by('s-title').focus()}};
  fields.forEach(function(f){var input=by('s-'+f);input.oninput=function(){draft[f]=input.value;changed()}});
  by('add-point').onclick=function(){add(blank())};
  ['edit','pulpit','handout'].forEach(function(m){by('s-'+m).onclick=function(){view(m,true)}});
  by('s-print').onclick=function(){window.print()};
  by('s-download').onclick=function(){
   var data=paint(),a=el('a'),url=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
   a.href=url;a.download=(readonlyLabel(draft).replace(/[^a-z0-9]+/gi,'-').slice(0,80)||'Sermon')+'-'+(mode==='handout'?'handout':'pulpit')+'.txt';
   document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},30000)
  };
  window.addEventListener('beforeunload',function(e){if(dirty||writing){e.preventDefault();e.returnValue=''}})
 })
})();
