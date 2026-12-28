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
 function readonlyLabel(n){return n.title.trim()||n.passage.trim()||'Untitled sermon'}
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
 // Use exactly the lines chosen by paint for this edition. Never serialize
 // the editor, its DOM, the draft object, or a notebook entry into a handout.
 function offline(rows,hand){
  function escape(text){
   return String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
  }
  var title='',index=[],main=[],point=0;
  rows.forEach(function(row){
   var tag=row[0],text=escape(row[1]),cls=row[2],id='';
   if(tag==='h2'){title=text;tag='h1'}
   else if(tag==='h3'){
    tag='h2';point++;id=' id="point-'+point+'"';
    index.push('<a href="#point-'+point+'">'+text+'</a>')
   }
   main.push('<'+tag+id+(cls?' class="'+cls+'"':'')+'>'+text+'</'+tag+'>')
  });
  var contents=index.length>1?'<nav aria-label="Outline">'+index.join('')+'</nav>':'';
  var css=`
   :root{color-scheme:light dark}
   body{margin:0 auto;max-width:36em;padding:clamp(1rem,5vw,4rem);color:#362318;background:#faf4e7;font:1.18rem/1.6 Georgia,serif;overflow-wrap:anywhere}
   body.pulpit{font-size:clamp(1.34rem,1.15rem + .8vw,1.72rem);line-height:1.7}
   main{border-block:3px double #a4804e;padding:1.4em 0}
   p,h1,h2{white-space:pre-wrap;orphans:3;widows:3}
   h1,h2,.s-reference{break-after:avoid}
   h1,h2{line-height:1.16;color:#662b1e;text-wrap:balance}
   h1{text-align:center;font-size:1.86em;margin:.32em 0}
   h2{font-size:1.32em;margin:1.65em 0 .45em;scroll-margin-top:1em}
   .eyebrow,.s-reference{color:#79432b}
   .eyebrow{font-size:.78em;text-align:center;letter-spacing:.12em;text-transform:uppercase}
   .s-reference{font-size:.96em;font-style:italic;margin:.2em 0 1em}
   h1+.s-reference{text-align:center}
   .s-thesis,.s-appeal{border-top:1px solid #b19972;padding-top:1.1em;font-style:italic}
   .s-question{font-weight:bold;break-after:avoid}
   .s-lines{height:3.4em;margin-top:2em;border-block:1px solid #ac9c82;break-inside:avoid}
   nav{margin:1.4em 0;border-block:1px solid #b19972;padding:.55em 0}
   nav a{display:block;padding:.4em;color:inherit;text-underline-offset:.18em}
   @media screen and (prefers-color-scheme:dark){body{background:#241c18;color:#faedda}h1,h2,.s-reference,.eyebrow{color:#f3ce96}}
   @page{margin:18mm}
   @media print{body,body.pulpit{padding:0;max-width:none;background:white;color:black;font-size:12pt}body.pulpit{font-size:16pt}nav{display:none}}
  `;
  if(contents)main.splice(main.findIndex(function(line){return line.startsWith('<h2 ') }),0,contents);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">'+
   '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
   '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">'+
   '<title>'+title+(hand?' · Study handout':' · Pulpit copy')+'</title><style>'+css+'</style></head>'+
   '<body class="'+(hand?'handout':'pulpit')+'"><main id="top">'+main.join('')+'</main>'+
   (contents?'<nav aria-label="Return"><a href="#top">Back to the outline</a></nav>':'')+'</body></html>'
 }
 function download(html){
  var rows=[],plain=paint(rows),hand=mode==='handout',data=html?offline(rows,hand):plain;
  var blob=new Blob([data],{type:(html?'text/html':'text/plain')+';charset=utf-8'});
  var name=(readonlyLabel(draft).replace(/[^a-z0-9]+/gi,'-').slice(0,80)||'Sermon')+'-'+(hand?'handout':'pulpit')+(html?'.html':'.txt');
  if(window.offerLocalFile){
   window.offerLocalFile(by(html?'s-offline':'s-download'),blob,name,(hand?'handout':'private pulpit copy')+(html?' (HTML)':' (text)'));
   return
  }
  var a=el('a'),url=URL.createObjectURL(blob);
  a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},30000)
 }
 function paint(rows){
  var hand=mode==='handout',out=[],count=0;
  paper.className='sermon-paper '+(hand?'handout':mode);
  paper.textContent='';
  function line(tag,t,cls){
   if(!t||!t.trim())return;
   paper.appendChild(el(tag,t,cls));out.push(t);if(rows)rows.push([tag,t,cls])
  }
  line('p',hand?'Study handout':'Pulpit copy','eyebrow');
  line('h2',readonlyLabel(draft));
  if(draft.title.trim())line('p',draft.passage,'s-reference');
  line('p',draft.claim,'s-thesis');
  draft.points.forEach(function(point){
   // A notes-only point has no public heading, number or writing lines.
   if(hand?!(point.heading+point.ref+point.ask).trim():!hasText(point))return;
   count++;
   line('h3',count+'. '+(point.heading||point.ref||'For discussion'));
   if(point.heading)line('p',point.ref,'s-reference');
   if(!hand)line('p',point.notes);
   line('p',point.ask,'s-question');
   if(hand){if(rows)rows.push(['div','','s-lines']);paper.appendChild(el('div','','s-lines'));out.push('_____________________________________________')}
  });
  if(!hand)line('p',draft.appeal,'s-appeal');
  by('s-print').setAttribute('aria-label',hand?'Print or save PDF · Handout':'Print or save PDF · Pulpit copy');
  by('s-download').textContent=hand?'Download handout text':'Download pulpit text';
  by('s-offline').textContent=hand?'Save offline handout':'Save offline pulpit copy';
  by('s-mode').textContent=hand?'Handout includes headings, references, the main thought and questions. Review these before sharing.':
   mode==='edit'?'Print and download use the pulpit copy. The handout shares your title, passage, main thought, headings, references and questions.':'Full manuscript in large type, including your closing appeal.';
  return out.join('\n\n')
 }
 function changed(){
  dirty=true;state.textContent='Saving…';paint();sync()
 }
 function view(m,focus){
  if(window.offerLocalFile)window.offerLocalFile.clear();
  closeReview();mode=m;by('compose').hidden=m!=='edit';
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
   control('heading','Heading · both copies',300,0,'A short title for this part');
   control('ref','Scripture or source · both copies',250,0,'Book, chapter and verses');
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
 // Build citations from known school routes only. Keep the original entry,
 // the question for later and the draft's public fields out of this copy.
 var kind=by('s-kind'),found=by('s-found'),review=by('s-review'),excerpt=by('s-excerpt'),
     feedback=by('s-feedback'),insert=by('s-insert'),preview=by('s-preview'),confirmCopy=by('s-confirm'),
     selected=null,opener=null,pending=null;
 function collect(data){
  var rows=[];
  function source(k,group,label,title,ref,href,body,date){
   if(typeof body!=='string'||!body.trim())return;
   var citation='Veymont · '+label+(title?' · '+title:'')+(ref&&title.indexOf(ref)<0?' · '+ref:'')+'\n'+href;
   rows.push({key:k,group:group,title:title||label,ref:ref,href:href,citation:citation,body:body,date:date||0})
  }
  Object.keys(data).forEach(function(k){
   var n=data[k];
   if(!n||n.sermon||typeof n.title!=='string'||typeof n.href!=='string')return;
   if(k.indexOf('nt-')===0&&/^\/new-testament\/[a-z0-9-]+(\/(paper|\d+)(\/[1-5])?)?$/.test(n.href)){
    source(k,n.href.endsWith('/paper')?'paper':'chapter','New Testament studies',n.title,'',n.href,n.body,n.date);return
   }
   var m=n.href.match(/^\/(courses|close-reading)\/([a-z0-9-]+)\/(paper|[1-9]\d{0,2})(?:\/([1-4]))?$/);
   var b=m&&books.find(function(book){return book[0]===m[2]});
   if(b){
    if(m[3]==='paper'){
     if(m[1]==='courses'&&!m[4])source(k,'paper','Final paper',n.title===b[1]+' · Final paper'?b[1]:b[1]+' · '+n.title,'',n.href,n.body,n.date);
     return
    }
    if(+m[3]>b[2]||Boolean(m[4])!==(m[1]==='close-reading'))return;
    var chapter=citationName(b)+' '+m[3],span=n.title.match(/^[^:]+:([1-9]\d{0,2}(?:[–-][1-9]\d{0,2})?) · /);
    var verse=/^[1-9]\d{0,2}$/.test(n.verse)?n.verse:span?span[1].replace('-','–'):'';
    var ref=chapter+(verse?':'+verse:'');
    var type=m[4]?(m[4]==='4'?'Chapter exercise':'Close reading '+m[4]):'Chapter study';
    source(k,m[4]?'close':'chapter',type,n.title===chapter?ref:n.title,ref,n.href,n.body,n.date)
   }else if(/^\/topics\/[a-z0-9-]+\/(?:[1-9]|1[0-6]|paper)$/.test(n.href)){
    source(k,'topic','Topical study',n.title,'',n.href,n.body,n.date)
   }else if(/^\/questions\/[a-z0-9-]+$/.test(n.href)){
    source(k,'question','Question of faith',n.title,'',n.href,n.body,n.date)
   }
  });
  function local(name){
   try{return JSON.parse(localStorage.getItem('veymont-'+name)||'null')}
   catch(e){by('storage').hidden=false;by('storage').textContent=e&&e.name==='SecurityError'?'This browser blocks local notes.':'Some local notes could not be opened.';return null}
  }
  var verses=local('entries')||{};
  Object.keys(verses).forEach(function(k){
   if(!/^\d{1,2}:[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(k))return;
   var nums=k.split(':'),b=books[+nums[0]],n=verses[k];
   if(!b||+nums[1]>b[2]||+nums[2]>176||!n||!n.note&&!n.bookmark)return;
   var ref=citationName(b)+' '+nums[1]+':'+nums[2];
   source('verse-'+k,'verse',n.note?'Verse note':'Bookmark · KJV',ref,ref,'/bible/'+b[0]+'/'+nums[1]+'#v'+nums[2],n.note||n.text,Date.parse(n.updated))
  });
  source('journal','journal','Commonplace book','','','/notebook#journal',local('journal'));
  var lessons=JSON.parse(desk.dataset&&desk.dataset.lessons||'[]');
  for(var i=1;i<=+document.body.getAttribute('data-count');i++){
   var lesson=lessons[i-1]||[];
   source('lesson-'+i,'lesson','Seminar lesson '+i,lesson[0]||'',lesson[1]||'','/lesson/'+i,local('response-'+i))
  }
  return rows.sort(function(a,b){return b.date-a.date})
 }
 function resetChoice(){
  by('s-share-ref').checked=false;by('s-reference-option').hidden=true;
  pending=null;confirmCopy.hidden=true;preview.textContent='';feedback.textContent='';insert.disabled=false
 }
 function closeReview(){
  selected=null;resetChoice();excerpt.value='';review.hidden=true;results.hidden=false
 }
 function openReview(x,trigger){
  resetChoice();selected=x;opener=trigger;
  results.hidden=true;review.hidden=false;
  by('s-name').textContent=x.citation.split('\n')[0];
  by('s-original').href=x.href;
  excerpt.value=x.body;
  var term=query.value.trim(),start=term?excerpt.value.toLowerCase().indexOf(term.toLowerCase()):-1;
  excerpt.focus();
  if(start>=0)excerpt.setSelectionRange(start,start+term.length);
  if(x.citation.length+2+excerpt.value.length>80000)feedback.textContent='This entry is too long for one point. Select the passage you want to use.'
 }
 function choose(whole){
  resetChoice();
  if(!selected)return;
  var text=whole?excerpt.value:excerpt.value.slice(excerpt.selectionStart,excerpt.selectionEnd);
  if(!text.trim()){feedback.textContent='Select some writing first, or preview the full entry.';excerpt.focus();return}
  var copy=selected.citation+'\n\n'+text;
  if(copy.length>80000){feedback.textContent='Select a shorter passage. A point can hold 80,000 characters including the citation.';excerpt.focus();return}
  preview.textContent=copy;confirmCopy.hidden=false;
  var count=text.match(/\S+/g).length;
  feedback.textContent=(whole?'Full entry':'Selection')+' · '+count+(count===1?' word.':' words.')+' Review the copy below.';
  var ref=passage(selected.ref);
  if(ref){
   by('s-reference-option').hidden=false;
   by('s-reference-label').textContent='Also use '+ref.ref+' as a public reference on the handout.'+(draft.passage?'':' This will set the preaching text too.')
  }
  preview.scrollTop=0;preview.focus()
 }
 by('s-back').onclick=function(){closeReview();(opener||query).focus()};
 by('s-pick').onclick=function(){choose(false)};
 by('s-whole').onclick=function(){choose(true)};
 insert.onclick=function(){
  if(!selected||pending||confirmCopy.hidden||mode!=='edit')return;
  if(draft.points.length>=60){feedback.textContent='This manuscript has 60 points. Remove one or start another manuscript.';return}
  // Check again before copying, without adopting any other tab's draft.
  var ref=by('s-share-ref').checked&&passage(selected.ref);
  var request={source:selected,copy:preview.textContent,owner:id,ref:ref?ref.ref:''};
  pending=request;insert.disabled=true;feedback.textContent='Checking the saved entry…';
  store.read(function(current){
   if(pending!==request||id!==request.owner||mode!=='edit')return;
   pending=null;insert.disabled=false;
   if(!current){feedback.textContent='Could not check the original. Your draft is unchanged. Try again.';return}
   var latest=collect(current),x=latest.find(function(row){return row.key===request.source.key});
   if(!x||x.date!==request.source.date||x.body!==request.source.body||x.citation!==request.source.citation){
    sources=latest;search(6);
    found.textContent='The original changed or is no longer available. Review the latest copy before adding it.';
    query.focus();return
   }
   closeReview();by('sources').open=false;
   add({heading:'',ref:request.ref,notes:request.copy,ask:''})
  })
 };
 function search(limit){
  closeReview();
  var phrase=query.value.toLowerCase().trim(),items=sources.filter(function(x){
   return (!kind.value||kind.value===x.group)&&(!phrase||(x.citation+' '+x.body).toLowerCase().indexOf(phrase)>=0)
  });
  found.textContent=items.length?items.length+(items.length===1?' entry':' entries')+' found.':
   phrase||kind.value?'No matching writing. Try a shorter phrase or a different source.':'Saved studies, final papers and verse notes will appear here.';
  results.textContent='';results.scrollTop=0;
  items.slice(0,limit).forEach(function(x){
   var at=phrase?x.body.toLowerCase().indexOf(phrase):-1,start=Math.max(0,at-55),end=Math.min(x.body.length,start+190);
   var summary=(start?'…':'')+x.body.slice(start,end)+(end<x.body.length?'…':'');
   var article=el('article'),button=action('Review and select',function(){openReview(x,button)});
   article.appendChild(el('strong',x.citation.split('\n')[0]));article.appendChild(el('p',summary,'small'));
   button.setAttribute('aria-label','Review and select from '+x.title);
   article.appendChild(button);results.appendChild(article)
  });
  if(items.length>limit)results.appendChild(action('Show more',function(){search(limit+10)}))
 }
 store.read(function(data){
  entries=data||{};unavailable=!data;sources=collect(entries);
  var hash=location.hash.slice(1),m=hash.match(/^text-([a-z0-9-]+?)-(\d+)(?:-v([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?)?$/);
  var b=m&&books.find(function(x){return x[0]===m[1]&&+m[2]>=1&&+m[2]<=x[2]&&(!m[4]||+m[4]>=+m[3])});
  var entry=sources.find(function(x){return 'from-'+x.key===hash});
  var text=b?citationName(b)+' '+m[2]+(m[3]?':'+m[3]+(+m[4]>+m[3]?'–'+m[4]:''):''):'';
  var existing=/^sermon-[a-z0-9]{8,36}$/.test(hash)&&entries[hash]&&entries[hash].sermon?hash:'';
  desk.hidden=false;load(existing,text);
  if(entry||b){by('sources').open=true;query.value=text}
  if(entry){sources.splice(sources.indexOf(entry),1);sources.unshift(entry)}
  if(!entry&&hash.indexOf('from-')===0)state.textContent='This study has no saved response yet. You can begin a sermon here.';
  if(!existing&&hash.indexOf('sermon-')===0)state.textContent='This manuscript could not be found in this browser. Check your notebook backup.';
  search(6);
  if(entry)openReview(entry);
  query.oninput=kind.onchange=function(){search(6)};
  menu.onchange=function(){load(menu.value);if(!dirty&&!writing)history.replaceState(null,'',date?'#'+id:location.pathname)};
  by('new-draft').onclick=function(){load('');if(!dirty&&!writing){history.replaceState(null,'',location.pathname);by('s-title').focus()}};
  fields.forEach(function(f){var input=by('s-'+f);input.oninput=function(){draft[f]=input.value;changed()}});
  by('add-point').onclick=function(){add(blank())};
  ['edit','pulpit','handout'].forEach(function(m){by('s-'+m).onclick=function(){view(m,true)}});
  by('s-print').onclick=function(){paint();window.print()};
  window.addEventListener('beforeprint',function(){by('compose').hidden=true;paint()});
  window.addEventListener('afterprint',function(){by('compose').hidden=mode!=='edit'});
  by('s-download').onclick=function(){download(false)};
  by('s-offline').onclick=function(){download(true)};
  window.addEventListener('beforeunload',function(e){if(dirty||writing){e.preventDefault();e.returnValue=''}})
 })
})();
