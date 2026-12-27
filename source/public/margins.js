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
  var books=JSON.parse(index.getAttribute('data-books')),limit=8,items=[];
  // Only saved verse text enters this exercise. Nothing about the reader’s
  // recall, notes or choices is written to storage or sent to the server.
  var launch=by('verse-practice'),deck=by('review-verses'),queue=[],roundSize=0;
  function reviewable(row){
   return row.saved.bookmark&&typeof row.saved.text==='string'&&row.saved.text.trim()
  }
  function card(){
   var current=queue[0],heading=by('recall-heading');
   heading.textContent=current?current.title:'Review complete';
   by('recall-progress').textContent=current?
    (roundSize-queue.length)+' of '+roundSize+' remembered':
    'You’ve reviewed '+roundSize+(roundSize===1?' bookmark.':' bookmarks.');
   by('recall-question').hidden=!current;
   by('recall-answer').textContent='';
   by('recall-controls').hidden=true;
   by('recall-peek').hidden=false;
   heading.focus();
  }
  if(launch&&deck&&deck.showModal){
   launch.onclick=function(){
    queue=items.filter(reviewable);
    if(!queue.length)return;
    roundSize=queue.length;
    deck.showModal();card()
   };
   by('recall-hint').onclick=function(){
    by('recall-answer').textContent=queue[0].saved.text.trim().split(/\s+/).map(function(w){return w[0]+'…'}).join(' ')
   };
   by('recall-show').onclick=function(){
    by('recall-answer').textContent=queue[0].saved.text;
    by('recall-peek').hidden=true;
    by('recall-controls').hidden=false;
    by('recall-again').focus()
   };
   by('recall-again').onclick=function(){queue.push(queue.shift());card()};
   by('recall-known').onclick=function(){queue.shift();card()};
   by('recall-end').onclick=function(){deck.close()};
   deck.onclose=function(){
    queue=[];by('recall-answer').textContent='';
    if(!launch.hidden)launch.focus()
   }
  }
  function list(){
   var q=by('filter-verses').value.toLowerCase().trim().replace(/^psalms\b/,'psalm'),marked=by('just-bookmarks').checked;
   var rows=items.filter(function(r){return (!marked||r.saved.bookmark)&&(!q||r.search.indexOf(q)>=0)});
   var box=by('verse-entries');box.textContent='';
   by('verse-count').textContent=rows.length?(rows.length===1?'1 saved verse':rows.length+' saved verses'):'No saved verses match.';
   rows.slice(0,limit).forEach(function(row){
    var record=row.saved,entry=make('article',''),link=make('a',row.title);
    link.href=row.url;entry.appendChild(link);
    if(record.bookmark)entry.appendChild(make('small','Bookmarked'));
    if(record.text)entry.appendChild(make('p',String(record.text)));
    if(record.note)entry.appendChild(make('p',String(record.note).slice(0,360)+(record.note.length>360?'…':'')));
    box.appendChild(entry)
   });
   by('more-verses').hidden=limit>=rows.length
  }
  function load(){
   var data=entries()||{};items=[];
   Object.keys(data).forEach(function(k){
    if(!/^\d{1,2}:[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(k)||!hasNote(data[k]))return;
    var p=k.split(':'),book=books[+p[0]],saved=data[k];
    if(!book||+p[1]>book[2]||+p[2]>176)return;
    var title=(book[1]==='psalms'?'Psalm':book[0])+' '+p[1]+':'+p[2];
    items.push({saved:saved,title:title,url:'/bible/'+book[1]+'/'+p[1]+'#note-v'+p[2],search:(title+' '+(saved.text||'')+' '+(saved.note||'')).toLowerCase()})
   });
   items.sort(function(a,b){return String(b.saved.updated||'').localeCompare(String(a.saved.updated||''))});
   if(launch&&deck&&deck.showModal){
    launch.hidden=!items.some(reviewable);
    if(deck.open)deck.close()
   }
   index.hidden=!items.length;by('to-verses').hidden=!items.length;list()
  }
  by('filter-verses').oninput=by('just-bookmarks').onchange=function(){limit=8;list()};
  by('more-verses').onclick=function(){limit+=12;list()};
  load();window.addEventListener('pageshow',load);
  window.addEventListener('storage',function(e){if(e.key===storage||e.key===null)load()});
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
 function includes(text,term){return (' '+normalized(text)+' ').indexOf(' '+term+' ')>=0}
 function uses(term){
  var block=by('term-uses'),ticket=++sequence;
  block.textContent='Checking this book…';
  loadJSON('/scripture/'+id+'.json').then(function(chapters){
   if(ticket!==sequence)return;
   var matches=[];
   chapters.forEach(function(lines,ch){lines.forEach(function(t,i){
    if(includes(t,term))matches.push([ch+1,i+1,t])
   })});
   block.textContent='';
   var total=matches.length,book=panel.getAttribute('data-name');
   var summary=make('summary',total+' matching verse'+(total===1?'':'s')+' in '+book),d=make('details','');
   d.appendChild(summary);
   function draw(offset){
    matches.slice(offset,offset+5).forEach(function(result){
     var url='/bible/'+id+'/'+result[0]+'#v'+result[1],a=link(book+' '+result[0]+':'+result[1],url);
     d.appendChild(a);paragraph(d,result[2])
    });
    if(offset+5<total)d.appendChild(act('Show more',function(){this.remove();draw(offset+5)}))
   }
   draw(0);d.open=total>0&&total<=3;
   block.appendChild(d);
   block.appendChild(link('Search the whole Bible','/search?q='+encodeURIComponent(term)))
  }).catch(function(){if(ticket===sequence)block.textContent='Could not load this book. Choose the word again to retry.'})
 }
 function choose(i){
  if(i<0){start=end=-1}
  else if(start<0||end>=0||start===i){start=i;end=-1}
  else end=i;
  var lo=end<0?start:Math.min(start,end),hi=end<0?start:Math.max(start,end);
  marks.forEach(function(el,j){el.setAttribute('aria-pressed',String(j>=lo&&j<=hi))});
  by('tray-term').hidden=lo<0;
  if(lo<0){sequence++;return}
  var phrase=verseWords.slice(lo,hi+1).join(' '),term=normalized(phrase);
  by('term-name').textContent=phrase;
  gloss(term,by('term-gloss'),lo,hi);wordbook(term);uses(term)
 }
 by('term-clear').onclick=function(){choose(-1);if(marks.length)marks[0].focus()};
 function copyVerse(n,i){
  trayVerse.textContent='';start=end=-1;marks=[];verseWords=[];
  var copy=by('v'+n).cloneNode(true);copy.querySelector('sup').remove();
  Array.prototype.forEach.call(copy.querySelectorAll('[data-word]'),function(w,j){
   var token=w.textContent,item=act(token,function(){show('study',false);choose(j)});
   item.setAttribute('aria-pressed','false');w.parentNode.replaceChild(item,w);
   marks.push(item);verseWords.push(token)
  });
  while(copy.firstChild)trayVerse.appendChild(copy.firstChild);
  choose(i)
 }
 function show(which,reset){
  Array.prototype.forEach.call(paneButtons,function(button){
   var k=button.getAttribute('data-pane');
   by('tray-'+k).hidden=k!==which;
   button.setAttribute('aria-pressed',String(k===which))
  });
  if(reset!==false)scroll.scrollTop=0;
  if(which==='refs'&&!collection.firstChild)references();
  if(which==='language'&&!by('tray-language').firstChild)language()
 }
 Array.prototype.forEach.call(paneButtons,function(button){
  button.onclick=function(){show(button.getAttribute('data-pane'))}
 });
 function close(){
  if(unsaved&&!window.confirm('This note could not be saved. Discard the unsaved draft?'))return false;
  if(request){request.abort();request=null}
  if(selected){
   var btn=buttons[selected];btn.setAttribute('aria-expanded','false');
   by('v'+selected).classList.remove('annotating')
  }
  sourceRequest++;sequence++;
  if(panel.open&&panel.close)panel.close();
  panel.removeAttribute('open');document.documentElement.classList.remove('tray-open');
  unsaved=false;selected=0;panel.hidden=true;return true
 }
 var originalTab=panel.querySelector('[data-pane="language"]');
 var languages=JSON.parse(originalTab.getAttribute('data-language-map')||'{}');
 function open(n,focus,i){
  if(!close())return;
  selected=n;speaker(n);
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
  copyVerse(n,i==null?-1:i);show(focus||entry&&entry.note&&i==null?'note':i==null?'refs':'study');
  panel.hidden=false;
  if(panel.showModal)panel.showModal();else panel.setAttribute('open','');
  document.documentElement.classList.add('tray-open');
  scroll.scrollTop=0;
  if(focus)note.focus()
 }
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
    source.appendChild(a)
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
  var m=location.hash.match(/^#note-v([1-9]\d{0,2})$/);
  if(!m||!buttons[+m[1]])return;
  if(selected!==+m[1])open(+m[1],false);
  by('v'+m[1]).scrollIntoView()
 }
 follow();window.addEventListener('hashchange',follow);
 window.addEventListener('pageshow',function(e){if(e.persisted)refresh()});
 window.addEventListener('storage',function(e){if(e.key===storage||e.key===null)refresh()});
 window.addEventListener('beforeunload',function(e){if(unsaved){e.preventDefault();e.returnValue=''}})
})();
