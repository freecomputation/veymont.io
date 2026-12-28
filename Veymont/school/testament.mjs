import {books,guides,testament} from '../.local/data.mjs';
import {words,listeningChapter} from './reading.mjs';
import {watchBeside} from './media.mjs';
import {citationText as cite,furtherStudy} from './margins.mjs';
const root='/new-testament';
const portable=true;
const nt=guides.slice(39);
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const prose=t=>t.split(/\n+/).map(p=>'<p>'+cite(p)+'</p>').join('');
const anchor=(path,label,cls='')=>`<a href="${root}${path}" class="${cls}">${safe(label)}</a>`;
const divisions=[
 [0,4,'The earthly ministry of Christ','What does Jesus announce to Israel? What does he entrust to his disciples after the resurrection? Read each Evangelist on his own terms.'],
 [4,5,'Acts and the Gentile mission','Follow Peter and Paul from Jerusalem to Rome. Distinguish what Luke records on one occasion from what the apostles require of the churches.'],
 [5,18,'Pauline studies','Trace the gospel of grace, the revelation of the mystery and the life of the body of Christ through thirteen letters.'],
 [18,19,'The Epistle to the Hebrews','Follow the argument from the speaking Son to the city to come. Weigh the warnings alongside the sufficiency of his sacrifice.'],
 [19,26,'The general epistles','Who receives these letters? Read James, Peter, John and Jude on living faith, suffering, love and the testing of teachers.'],
 [26,27,'The Revelation of Jesus Christ','Begin with the seven churches. Follow John through judgment, the reign of Christ and the new creation.']
];
const weeks=nt.flatMap((g,i)=>g.studies.map((s,j)=>({g,i,c:j+1,s})));
const first=g=>weeks.findIndex(w=>w.g===g)+1;
const address=(w,d='')=>'/'+w.g.id+'/'+w.c+(d?'/'+d:'');
const dayNames=['First reading','Second reading','Third reading','Right division','Examination'];
const year=n=>Math.floor((n-1)/52)+1;
const display=w=>w.g.name+' '+w.c;
const zone=i=>divisions.find(([a,z])=>a<=i&&i<z);
const doctrine=n=>'/doctrine/'+n;
const library=()=>testament.doctrine;
const course=g=>testament.books[nt.indexOf(g)];
const menu=`<nav class="nt-nav" aria-label="New Testament studies">${anchor('','New Testament')}${anchor('/plan','Five-year plan')}${anchor('/pauline','Pauline studies')}${anchor('/doctrine','Doctrine')}${anchor('/method','Method')}</nav>`;
function page(title,description,body,wide=false){
 return {section:'Courses',title,description,cls:'nt'+(wide?' nt-wide':''),body:menu+body};
}
export function testamentPaths(){
 const paths=[root,...['plan','pauline','method','doctrine'].map(k=>root+'/'+k),...library().map((_,i)=>root+doctrine(i+1))];
 for(const g of nt)paths.push(root+'/'+g.id);
 for(const w of weeks)for(const d of ['',1,2,3,4,5])paths.push(root+address(w,d));
 return paths;
}
const section=(n,title)=>`<p class="eyebrow">${n}</p><h1>${safe(title)}</h1>`;
const list=rows=>'<ol class="nt-list">'+rows.join('')+'</ol>';
const item=(path,title,small,key='',count='')=>`<li><a href="${root}${path}"><span>${safe(title)}<small>${safe(small)}</small></span>${key?`<span class="nt-mark" data-mark="${key}">${count}</span>`:''}</a></li>`;
const bookList=(start,end)=>list(nt.slice(start,end).map(g=>item('/'+g.id,g.name,course(g).title,'range:'+first(g)+':'+g.chapters,g.chapters+' ch.')));
const resume=(a,z,t)=>`<div class="nt-resume" data-scope="${a}:${z}"><p class="eyebrow">${t}</p>
 <p class="nt-where">${display(weeks[a-1])} · First reading</p><progress max="${(z-a+1)*5}" value="0" aria-label="Daily lessons completed"></progress>
 <p class="nt-total">${z-a+1} weeks · ${((z-a+1)*5).toLocaleString('en-US')} lessons</p>
 <a class="primary" href="${root+address(weeks[a-1],1)}">Begin study</a></div>`;
const routeMap=()=>`<div hidden data-routes="${safe(JSON.stringify(nt.map(g=>[g.id,g.name,g.chapters])))}"></div>`;
function finder(){
 return `<form class="nt-find" data-finder="${safe(JSON.stringify(testament.ranges))}" hidden><h2>Find a verse</h2>
 <label>Book<select name="book">${nt.map((g,i)=>'<option value="'+i+'">'+g.name+'</option>').join('')}</select></label>
 <label>Chapter<select name="chapter"></select></label>
 <label>Verse<select name="verse"></select></label>
 <div class="nt-find-actions"><a class="primary" href="/new-testament/matthew/1/1#v1">Open study</a>
 <a class="nt-to-comment" data-commentary hidden>Read commentary</a></div></form>`;
}
function commentaryIndex(){
 const notes=testament.notes,total=Object.values(notes).reduce((a,b)=>a+b,0);
 if(!total)return '';
 const groups=nt.map(g=>{
  const chapters=Array.from({length:g.chapters},(_,i)=>i+1).filter(n=>notes[g.id+'/'+n]);
  if(!chapters.length)return '';
  const link=n=>`<a id="nt-note-${g.id}-${n}" href="/bible/${g.id}/${n}#comment-1" aria-label="${g.name} ${n} commentary">${n}</a>`;
  return `<details class="nt-volume"><summary>${g.name}</summary><div>${chapters.map(link).join(' ')}</div></details>`;
 });
 return `<details class="nt-library"><summary>Verse commentary <small>${total.toLocaleString('en-US')} of 7,957 verses</small></summary><p>Choose a book and chapter to read Veymont’s commentary beside the KJV.</p><section class="nt-volumes" aria-label="Books with verse commentary">${groups.join('')}</section></details>`;
}
function landing(){
 const title='School of New Testament Studies';
 return page(title,'Study every verse of the New Testament in the KJV, from Matthew through Revelation. Follow a five-year plan or begin with any book.',`
 <div class="nt-opening"><div>${section('Veymont  ·  Specialist studies',title)}
 <p class="nt-intro">Why does Jesus send the twelve to Israel in Matthew 10, yet command them to teach all nations in Matthew 28? Follow the change through Acts and into Paul’s letters.</p>
 <p>${anchor('/method','Learn to rightly divide the word of truth','textlink')}</p></div>
 ${resume(1,260,'Your next lesson')}</div>
 ${routeMap()}${finder()}${commentaryIndex()}<div class="nt-shelf"><h2>Six divisions</h2><p>All 27 books are open. Choose a book for its seminar, chapter studies and research paper. The ${anchor('/plan','daily plan')} covers all 7,957 verses in five readings and exercises a week.</p></div>
 <div class="nt-divisions">${divisions.map(([a,z,title,summary],j)=>`<section id="division-${j+1}"><p class="eyebrow">${['I','II','III','IV','V','VI'][j]} &nbsp; · &nbsp; ${nt[a].name}${z-a>1?' – '+nt[z-1].name:''}</p>
 <h3>${a===5?anchor('/pauline',title):title}</h3><p>${summary}</p>
 ${a===5?`<p>${anchor('/pauline','Open the thirteen letters','textlink')}</p>`:bookList(a,z)}</section>`).join('')}</div>
 <div class="nt-shelf"><h2>${anchor('/doctrine','Advanced doctrine')}</h2><p>Fourteen seminars take up Israel and the Church, the two commissions, baptism, assurance, the judgments and the coming of Christ. Compare the dispensational argument with a competing reading and defend your conclusion from Scripture.</p></div>
 <p class="nt-fine">Free, self-paced KJV study. Lessons include Veymont’s close readings, new examinations and specialist seminars. Your writing stays in your browser. Keep a <a href="/notebook">notebook backup</a>.</p>`,true);
}
function paul(){
 const title='Pauline studies';
 return page(title,'Study the thirteen letters from Romans to Philemon. Trace Paul’s commission to the Gentiles, grace, the Church and the hope of resurrection.',`${section('Romans to Philemon',title)}
 <p class="nt-intro">Paul calls himself the apostle of the Gentiles. Why, then, does he go first to the synagogue? Set ${cite('Romans 11:13–15')} beside ${cite('Acts 13:42–49')}. His own explanation comes in the middle of an argument about Israel.</p>
 ${resume(first(nt[5]),first(nt[18])-1,'Next in Paul’s letters')}${routeMap()}
 <h2>Grace and the churches</h2>${bookList(5,9)}
 <h2>Christ and his body</h2>${bookList(9,12)}
 <h2>The coming of the Lord</h2>${bookList(12,14)}
 <h2>Ministry and personal letters</h2>${bookList(14,18)}
 <h2>Three questions to carry through the letters</h2>
 <p>${anchor(doctrine(4),'How do Peter’s and Paul’s commissions differ?')} Mark where each addresses people outside his usual field. Compare ${cite('Galatians 2:7–10')} with ${cite('Acts 10:34–48')}.</p>
 <p>${anchor(doctrine(5),'What was hidden?')} Trace the promise in ${cite('Galatians 3:8')} and the mystery in ${cite('Ephesians 3:3–9')}. Identify precisely what was known and what was newly disclosed.</p>
 <p>${anchor(doctrine(8),'What assurance can a believer offer another?')} Read ${cite('Romans 8:31–39')} with ${cite('1 Corinthians 10:1–13')}. Write a letter that preserves the force of both.</p>`);
}
function method(){
 return page('Rightly dividing the word of truth','Learn six questions for reading a command, promise, narrative or prophecy. Compare Matthew 19 with Acts 16 and Romans 4.',`
 ${section('Orientation · 2 Timothy 2:15','Rightly dividing the word of truth')}
 <p class="nt-intro">Read ${cite('2 Timothy 2:14–19')}. Three verses after Paul charges Timothy to handle the word of truth rightly, he names two men whose teaching unsettles believers. They have misplaced the resurrection in time.</p>
 <p>Now compare ${cite('1 Corinthians 15:20–23')}. Christ has risen. Those who belong to him will rise at his coming. The truth of the first statement gives believers grounds for the second. Saying both events have happened takes away the very hope Paul is teaching.</p>
 <h2>Six questions for every passage</h2>${questions()}
 <h2>A worked comparison</h2>
 <p>In ${cite('Matthew 19:16–26')} a wealthy young man asks Jesus about eternal life. In ${cite('Acts 16:25–34')} a jailer asks Paul and Silas about salvation. Write down the first answer in each conversation, then read to the end of both scenes.</p>
 <h3>History and audience</h3><p>Jesus speaks to a man who claims to have kept the commandments. Asked to part with his possessions and follow Jesus, he goes away sorrowful. The disciples’ astonishment prompts a statement about what only God can do. At Philippi, after the resurrection, the jailer hears a call to believe on the Lord Jesus Christ. The word is spoken to his household, and care for the prisoners follows that very night.</p>
 <h3>Doctrine and inference</h3><p>A dispensational reading gives weight to Christ’s ministry under the law (${cite('Galatians 4:4–5')}) and the apostles’ proclamation after the cross (${cite('1 Corinthians 15:1–4')}). Another reading emphasises how the command exposes a particular man’s dependence on riches. Both must account for Matthew 19:26 and for Abraham’s faith in ${cite('Romans 4:1–12')}. What evidence would justify a further claim about how people in each age were saved?</p>
 <h3>Spiritual application</h3><p>Try counseling a person who wants to purchase peace with God. Explain the place of faith, the danger of trusting possessions and the care shown by the jailer. Show why you chose each text.</p>
 ${portable?'':'<aside class="nt-note"><h3>A pastor’s approach</h3><p>Hear Jared Shumate’s <a href="/watch/shumate-bible-times">Bible Times</a>, with Ephesians 3:1–5 and 20–21 open beside you. Distinguish what the passage states from the teacher’s inferences and applications. Which conclusions follow directly from these verses? Which require comparison with other Scripture?</p></aside>'}
 <p>This course teaches from a dispensational perspective. “Pauline” describes our study of the thirteen letters from Romans through Philemon. These divisions organise the course. Scripture itself remains the test of the outline. Guest teachers speak for themselves.</p>
 <p>${anchor('/matthew/1/1','Begin Matthew','primary')} &nbsp; ${anchor('/pauline','Study Paul’s letters')}</p>`);
}
function questions(){
 return '<ol class="nt-questions">'+['Who speaks? Distinguish the narrator from anyone quoted or challenged.','To whom? Find the address, pronouns and any change of audience.','When? Locate the scene in relation to the cross, resurrection and mission to the Gentiles.','What happened? Reconstruct the question, promise or conflict that calls for these words.','Who is bound by this teaching? Compare the original charge with instruction to the churches.','How should I respond? Give one faithful application and one misuse to avoid.'].map(q=>'<li>'+q+'</li>').join('')+'</ol>';
}

function plan(){
 return page('Five-year study plan','Follow 260 weeks of New Testament studies. Resume the next open reading, compare interpretations, take a chapter examination and prepare a paper for each book.',`
 ${section('260 weeks · 1,300 daily lessons','Five years in the New Testament')}
 <p class="nt-intro">One chapter each week. Read three passages in order, spend a day on doctrine, then take an examination and work through a pastoral case. The schedule follows your progress. You can begin anywhere or take longer on a difficult week.</p>
 ${routeMap()}${resume(1,260,'Next unfinished day')}
 <p id="nt-record" role="status"></p>
 <p>Read each book’s seminar as you begin it, draft the paper as you go and review it at the end. The fourteen doctrine seminars are assigned to particular weeks below. Marks for these longer projects are separate from your daily totals.</p>
 ${Array.from({length:5},(_,i)=>{
 const a=i*52,b=a+52;
 return `<details class="nt-year" data-year="${i+1}"><summary>Year ${i+1} · ${display(weeks[a])} – ${display(weeks[b-1])} <small data-mark="range:${a+1}:52"></small></summary>
 ${weeks.slice(a,b).map((w,j)=>{
 const n=a+j+1;
 return `<div class="nt-week"><div><small>Week ${j+1}</small>${anchor(address(w),display(w))}</div>${dayLinks(w,n)}
 ${w.c===1?anchor('/'+w.g.id,'Opening seminar','nt-extra'):''}${assigned(n)}${w.c===w.g.chapters?anchor('/'+w.g.id+'/paper',w.g.name+' paper','nt-extra'):''}</div>`;
 }).join('')}</details>`;
 }).join('')}
 <p class="nt-fine">The examination saves your best score. Four correct answers out of five complete the day. Marks are kept on this device. Written work stays in <a href="/notebook">My Notebook</a> in this browser.</p>`);
}
const assignedWeeks=[1,128,28,164,171,91,219,210,99,145,154,186,251,258];
function assigned(n){
 const i=assignedWeeks.indexOf(n);
 return i<0?'':anchor(doctrine(i+1),'Seminar · '+library()[i].title,'nt-extra');
}
function dayLinks(w,n,current=0){
 return `<nav class="nt-days" aria-label="${display(w)} study days">${dayNames.map((t,i)=>`<a data-mark="t${n}-${i+1}" data-day="${i+1}" aria-label="Day ${i+1} · ${t}" ${i+1===current?'aria-current="page"':''} href="${root+address(w,i+1)}">${i+1}</a>`).join('')}</nav>`;
}
const workshop=(key,title,prompt,writing,paper='')=>writing('nt-'+key,title,prompt,paper?1200:30,paper)+`
 <div class="nt-actions"><button type="button" data-print>Print</button><button type="button" data-save>Download writing</button></div></section>`;
function finish(key,path,label){
 return `<div class="nt-end"><button type="button" class="primary" data-complete="${key}">Mark complete</button> ${anchor(path,label,'textlink')}</div><p class="nt-msg" role="status"></p>`;
}
const seminarBody=r=>`<p class="nt-intro">${cite(r.question)}</p><div class="nt-refs">${r.refs.map(t=>cite(t.replace('-','–'))).join(' ')}</div>
 <h2>Follow the argument</h2>${prose(r.reading)}
 <h2>Test the reading</h2>${prose(r.alternative)}`;
const review=r=>`<details class="nt-note"><summary>Compare a worked response</summary>${prose(r.defense)}</details>`;
function doctrines(){
 return page('Advanced doctrine','Study fourteen questions in dispensational theology. Compare the passages, examine a competing account and defend a reading.',`
 ${section('Fourteen seminars','Advanced doctrine')}
 <p class="nt-intro">What does the passage establish? What have we inferred by bringing several passages together? Keep those two answers separate while you test each reading.</p>
 ${list(library().map((r,j)=>item(doctrine(j+1),r.title,r.question,'d'+(j+1)+'-1')))}`);
}
function seminar(n,writing){
 const r=library()[n-1],w=weeks[assignedWeeks[n-1]-1];
 const other=weeks.filter(x=>r.refs.some(t=>t.startsWith(display(x)+':')));
 return page(r.title,r.question,`${section('Doctrine  ·  Seminar '+n+' of 14',r.title)}
 ${seminarBody(r)}${workshop('doctrine-'+n,r.title,r.practice,writing)}${review(r)}
 <h2>Return to the chapters</h2><nav class="nt-refs">${[...new Set([w,...other])].map(x=>anchor(address(x),display(x))).join(' ')}</nav>
 ${finish('d'+n+'-1',n===14?'/doctrine':doctrine(n+1),n===14?'All seminars':'Next seminar')}`);
}
function book(g,i,writing){
 const r=course(g),a=first(g),title=g.name+' · '+r.title;
 return page(title,r.question,`${section(zone(i)[2]+' · '+g.name,r.title)}
 <p class="nt-intro">${cite(r.question)}</p>
 ${routeMap()}${resume(a,a+g.chapters-1,g.name+' · Daily studies')}
 <h2 id="chapters">Chapters</h2>
 <nav class="nt-chapters" aria-label="${g.name} chapters">${g.studies.map((s,j)=>`<a data-mark="range:${a+j}:1" aria-label="${g.name} ${j+1}" href="${root}/${g.id}/${j+1}">${j+1}</a>`).join('')}</nav>
 <p>${anchor('/'+g.id+'/paper','Research paper')} · <a href="/courses/${g.id}">Book course</a> · <a href="/bible/${g.id}">KJV reader</a></p>
 <h2 id="seminar">Opening seminar</h2><h3>Six questions for ${g.name}</h3>${bearings(g)}${seminarBody(r).replace(/^<p class="nt-intro">.*?<\/p>/,'')}
 ${workshop(g.id,title,r.practice,writing)}${review(r)}
 ${finish('b'+(i+1)+'-1','/'+g.id+'/1/1','First reading')}`);
}
function paper(g,i,writing,paperLibrary){
 const r=course(g),title=g.name+' research paper';
 return page(title,r.paper,`${section('Research colloquium',title)}
 <p class="nt-intro">${cite(r.paper)}</p>
 <p>Plan for 1,200–2,000 words. State a claim that could be challenged. Work through three passages in context, give the strongest objection a fair hearing and explain what difference your conclusion makes in a congregation.</p>
 <details class="nt-note"><summary>A possible structure</summary>${prose(r.outline)}</details>
 <nav class="nt-refs">${r.refs.map(t=>cite(t)).join(' ')}</nav>
 ${workshop(g.id+'-paper',title,'Write your argument. Give chapter and verse for each claim. Cite the speaker and title when discussing a sermon.',writing,paperLibrary())}
 <h2>Before recording your paper</h2>
 <p>Give yourself up to five points for each criterion. Revisit your weakest section and keep a dated copy before revising. Your mark records your review of the work.</p>
 <ol class="nt-questions"><li>Does the thesis answer the specific question about ${g.name}?</li><li>Could another reader trace the argument from the cited KJV passages?</li><li>Does the paper separate original audience, doctrinal inference and present application?</li><li>Which passage puts the most pressure on the thesis, and how does the paper handle it?</li></ol>
 ${finish('b'+(i+1)+'-2',i<26?'/'+nt[i+1].id:'/plan',i<26?'Next book · '+nt[i+1].name:'Review the plan')}`);
}
function outline(w,n,ch){
 const {g,c,s}=w,ref=display(w),title=ref+' · '+ch.title;
 return page(title,ch.intro,`<p>${anchor('/'+g.id,g.name+' seminar')} · <a href="/bible/${g.id}/${c}">${ref} KJV</a></p>
 ${section('Year '+year(n)+' · Week '+((n-1)%52+1)+' · '+ref,ch.title)}<p class="nt-intro">${cite(ch.intro)}</p>
 ${list([...ch.sessions.map((r,j)=>item(address(w,j+1),r.title,'Day '+(j+1)+' · '+ref+':'+r.range.replace('-','–'),'t'+n+'-'+(j+1))),
 item(address(w,4),'Right division','Day 4 · '+s.question,'t'+n+'-4'),
 item(address(w,5),'Examination and pastoral case','Day 5 · '+ch.pastoral.question,'t'+n+'-5')])}
 ${assigned(n)}
 <h2>Alongside the chapter</h2>
 <div class="nt-related">${watchBeside(g.id+'/'+c)}<a href="/close-reading/${g.id}/${c}#teaching">Leader’s guide and handout</a><a href="/courses/${g.id}/${c}">Chapter course</a>${anchor('/'+g.id+'/paper','Research paper')}</div>
 <div class="nt-end">${n>1?anchor(address(weeks[n-2]),'Previous · '+display(weeks[n-2])):''}${n<260?anchor(address(weeks[n]),'Next · '+display(weeks[n])):''}</div>`);
}

const headingNames=['Speaker','Audience','Time','Historical setting','Doctrinal bearing','Spiritual application'];
function bearings(g){
 return `<dl class="nt-bearings">${course(g).setting.map((v,i)=>'<dt>'+headingNames[i]+'</dt><dd>'+cite(v)+'</dd>').join('')}</dl>`;
}
function passage(path){
 const [id,c,range]=path.split('/'),b=books.find(x=>x.id===id);
 return cite(b.name+' '+c+':'+range.replace('-','–'));
}
function examine(w,n){
 // Recall prior material at increasing intervals. The first weeks supply
 // comparisons from Matthew’s opening chapters.
 const {c}=w;
 function check(wk,isCase,lead){
  const a=weeks[wk-1],q=isCase?testament.cases[wk-1]:(testament.checks[a.g.id+'/'+a.c]||a.s.check);
  const [v,ask,yes,no,other,why]=q;
  return [lead+' · '+display(a),ask,[yes,no,other],display(a)+':'+v,why||'Read the verse aloud, then name the person speaking and the one addressed.'];
 }
 const items=[check(n,false,'Text'),check(n,true,'Doctrine')];
 if(n>1)items.push(check(n-1,true,'Previous chapter'));
 if(n>4)items.push(check(n-4,false,'Four-week review'));
 if(n>12)items.push(check(n-12,true,'Twelve-week review'));
 if(items.length<5){
  const comparisons=[
   ['What breaks the repeated pattern of fathers begetting sons when Matthew reaches Joseph?',['He calls Joseph the husband of Mary.','He says Joseph begat Jesus.','He ends the list before Joseph.'],'Matthew 1:16','The line continues through Joseph, but the relative clause points to Mary as the one of whom Jesus was born.'],
   ['Which event marks the end of the middle group of fourteen generations?',['The carrying away into Babylon','The reign of David','The birth of Christ'],'Matthew 1:17','Read all three groups from their common boundaries. The captivity closes one span and opens another.'],
   ['What interpretation does Matthew give the name Emmanuel?',['God with us','The Lord will provide','The king of the Jews'],'Matthew 1:23','Matthew supplies this meaning as he identifies the birth with the promise in Isaiah 7:14.'],
   ['Why do the wise men return by a different route?',['God warns them in a dream.','The star disappears.','Herod closes the road.'],'Matthew 2:12','The warning concerns returning to Herod. A different warning to Joseph follows in verse 13.'],
   ['Who objects to baptizing Jesus?',['John','The Pharisees','The publicans'],'Matthew 3:13–15','John sees his own need. Jesus answers by speaking of fulfilling all righteousness.'],
   ['What is Simon Peter doing when Jesus calls him and Andrew?',['Casting a net','Mending a net with Zebedee','Teaching in a synagogue'],'Matthew 4:18–22','Distinguish the two pairs of brothers. James and John are mending their nets.']
  ];
  let idx=c===1?0:c===2?1:c===3?2:c===4?3:(c-5)%comparisons.length;
  while(items.length<5){
   const [ask,choices,verse,why]=comparisons[idx++];
   items.push(['Opening comparisons · '+verse.split(':')[0],ask,choices,verse,why]);
  }
 }
 const questions=items.map(([lead,ask,choices,verse,why],i)=>{
  const order=[[0,2,1],[1,2,0],[2,0,1],[2,1,0],[0,1,2],[1,0,2]][(n*7+i*5+Math.floor(n/4))%6];
 return `<fieldset data-answer="${order.indexOf(0)}"><legend><small>${i+1}. ${safe(lead)}</small>${safe(ask)}</legend>
  ${order.map((idx,k)=>`<label><input required type="radio" name="q${i}" value="${k}"><span>${safe(choices[idx])}</span></label>`).join('')}
  <div class="nt-feedback" hidden><b></b> ${safe(choices[0])}<p>${cite(verse)} · ${cite(why)}</p></div></fieldset>`;
 }).join('');
 return `<form class="nt-exam" data-exam="${n}"><p>Answer all five questions. Use the linked texts after checking your answers. Later examinations return to earlier chapters. A score of four or five completes the day. Retake it at any time.</p>
 <p class="nt-best"></p>${questions}<button class="primary" type="submit">Check answers</button> <button type="reset">Try again</button><p class="nt-msg" role="status" tabindex="-1"></p></form>`;
}
function recurring(lines,v){
 // Use actual English word sequences from this chapter. Prefer the longest
 // distinctive shared phrase. A verbal echo alone does not prove dependence.
 const target=lines[v-1],matches=target.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g)||[];
 for(let size=Math.min(6,matches.length);size>=1;size--){
  let best;
  for(let j=0;j<=matches.length-size;j++){
   const phrase=matches.slice(j,j+size).join(' ');
   if(phrase.length<6||!target.includes(phrase))continue;
   const re=new RegExp('\\b'+phrase+'\\b','i'),other=[];
   lines.forEach((line,i)=>{if(i!==v-1&&re.test(line))other.push(i+1)});
   if(other.length&&(!best||other.length<best.other.length))best={phrase,other};
  }
  if(best)return best;
 }
}
function closeText(w,range,lines,margin,program,notes,further){
 const {g,c}=w,ref=display(w),base='/bible/'+g.id+'/'+c;
 const [a,z=a]=range.split('-').map(Number);
 return `<section class="nt-text"><h2>${ref}:${range.replace('-','–')} <small>KJV</small></h2>
 <p class="nt-fine">Open any verse for comparison and notes. The red lettering marks words attributed to Christ.</p>
 ${program?`<div class="nt-audio"><audio preload="none" data-program="${safe(JSON.stringify(program))}"></audio>
 <button type="button" data-play="${a}-${z}">Hear passage</button><button type="button" data-stop hidden>Stop</button>
 <span role="status"></span><small>${program.tracks.map(t=>safe(t.reader)).join(', ')} · LibriVox. Verse timings are approximate.</small></div>`:''}
 ${lines.slice(a-1,z).map((line,i)=>{
 const v=a+i,tag=ref+':'+v,pair=recurring(lines,v);
 const related=margin[v-1][0].map(([index,ch,b,end])=>cite(books[index].name+' '+ch+':'+b+(end!==b?'–'+end:''))).join(' ');
 const handle=base+'#v'+v,note=notes?.[v-1];
 return `<details id="v${v}" class="nt-verse"><summary><sup>${v}</sup><span>${words(g.id,c,v,line)}</span></summary>
 <div class="nt-tools"><div class="nt-actions">${program?`<button type="button" data-play="${v}">Hear verse ${v}</button>`:''}
 <button type="button" data-ref="${tag}">Add to notes</button><a href="${handle}">Full chapter</a>${portable?'':`<a href="/scripture/${g.id}/${c}/${v}">Research verse</a>`}</div>
 ${note?`<section class="nt-exposition"><p class="eyebrow">Verse commentary &nbsp; · &nbsp; ${tag}</p><h3>${safe(note[0])}</h3>${note.slice(1).map(t=>'<p>'+cite(t)+'</p>').join('')}<a href="${base}#comment-${v}">Read beside the chapter</a>${furtherStudy(further?.[v-1])}</section>`:''}
 ${pair?`<p>Trace <b>“${safe(pair.phrase)}”</b> in ${pair.other.slice(0,4).map(k=>cite(ref+':'+k)).join(', ')}. What changes with the speaker or the subject?</p>`:`<p>Read ${cite(ref+':'+Math.max(1,v-1)+'–'+Math.min(lines.length,v+1))}. What does verse ${v} add to the thought?</p>`}
 ${related?'Compare <span class="nt-refs">'+related+'</span>':''}</div></details>`;
 }).join('')}
 <p class="nt-fine"><a href="${base}#v${a}">Read the whole chapter</a> · Cross-references from <a href="https://www.openbible.info/labs/cross-references/" rel="noreferrer">OpenBible.info</a> (CC BY).</p></section>`;
}
function reading(w,d,ch,lines,margin,program){
 const r=ch.sessions[d-1],v=ch.discussion.sessions[d-1];
 const body=lines?closeText(w,r.range,lines,margin,program,ch.exposition,ch.further):'<p>The KJV text and recordings are unavailable in this region. Follow the references in your own King James Bible.</p>';

 return [r.title,r.prompt,body+`<h2>Follow the passage</h2>${r.paragraphs.map(t=>'<p>'+cite(t)+'</p>').join('')}
 <aside class="nt-note"><h3>Compare the witnesses</h3><p>${passage(r.paired)} &nbsp; · &nbsp; ${passage(r.further)}</p><p>${cite(r.prompt)}</p></aside>
 <details class="nt-more"><summary>Second reading · ${safe(v.title)}</summary><p>${passage(w.g.id+'/'+w.c+'/'+v.range)} · ${passage(v.paired)}</p>${v.paragraphs.map(t=>'<p>'+cite(t)+'</p>').join('')}<p>${cite(v.prompt)}</p></details>
 <details class="nt-more"><summary>Right division · ${w.g.name}</summary>${bearings(w.g)}${questions()}</details>`];
}
function division(w,n,ch){
 const {s,g,c}=w,ref=display(w),[v,ask]=testament.cases[n-1];
 const refs=s.refs.map(([verse,i,c,a,z])=>`<li>${cite(ref+':'+verse)} &nbsp; · &nbsp; ${cite(books[i].name+' '+c+':'+a+(z>a?'–'+z:''))}</li>`).join('');
 return `<p class="nt-intro">${cite(ask)}</p><p>Begin with ${cite(ref+':'+v)}. Give a provisional answer before reading the notes. Which speaker, audience and moment in the argument control your answer?</p>
 <h2>Set the passage in its book</h2><p>Use these six observations about ${g.name} as a starting point. Which would you qualify for the particular scene in chapter ${c}?</p>${bearings(g)}
 <h2>Read across the chapter</h2><p>${cite(s.question)}</p><p>${cite(s.note)}</p>
 <ul>${refs}</ul><p>${cite(ch.synthesis)}</p>
 <details class="nt-more"><summary>Check your reasoning against the lesson</summary><p>${cite(testament.cases[n-1][5])}</p><p>${cite(course(g).question)}</p></details>
 <h2>From exposition to counsel</h2><p>${cite(ch.discussion.case[1])}</p>
 <details class="nt-more"><summary>One pastoral response</summary><p>${cite(ch.discussion.case[2])}</p><p>${cite(ch.discussion.case[3])}</p></details>
 ${assigned(n)}<div class="nt-related">${watchBeside(g.id+'/'+w.c)}${anchor('/'+g.id+'#seminar','Return to the seminar')}</div>`;
}
async function lesson(w,n,d,ch,asset,gb,writing){
 const {g,c}=w,ref=display(w),key=g.id+'-'+c+'-'+d,base=address(w);
 let title,description,body;
 if(d<=3){
  const [scripture,margins]=gb?[]:await Promise.all([asset('/scripture/'+g.id+'.json'),asset('/margins/'+g.id+'.json')]);
  [title,description,body]=reading(w,d,ch,scripture?.[c-1],margins?.[c-1],gb?null:listeningChapter(g.id,c));
 }else if(d===4){
  title='Right division in '+ref;
  description=testament.cases[n-1][1];
  body=division(w,n,ch);
 }else{
  title=ref+' examination';
  description=ch.pastoral.question;
  body=examine(w,n)+`<h2>Pastoral examination</h2><p>${cite(ref+':'+ch.pastoral.verse)} · ${cite(description)}</p>
   <details class="nt-more"><summary>Compare your answer</summary><p>${cite(ch.pastoral.example)}</p><p>${cite(ch.pastoral.revision)}</p></details>`;
 }
 const full=d<=3?ref+':'+ch.sessions[d-1].range.replace('-','–')+' · '+title:title;
 const head=`<div class="nt-week"><div>${anchor('/'+g.id,g.name)} · ${anchor(base,'Chapter '+c)}</div>${dayLinks(w,n,d)}</div>
 ${section('Year '+year(n)+' · Week '+((n-1)%52+1)+' · Day '+d,title)}`;
 const prompt=d===4?ch.discussion.synthesis:description;
 const next=d<5?address(w,d+1):c===g.chapters?'/'+g.id+'/paper':address(weeks[n]);
 const label=d<5?'Day '+(d+1)+' · '+dayNames[d]:c===g.chapters?g.name+' paper':'Next · '+display(weeks[n]);
 return page(full,description,head+body+workshop(key,full,prompt,writing)+
 (d<5?finish('t'+n+'-'+d,next,label):`<div class="nt-end">${anchor(next,label,'primary')}</div>`));
}
export async function testamentPage(path,asset,gb,writing,paperLibrary){
 if(path===root)return landing();
 if(path===root+'/pauline')return paul();
 if(path===root+'/plan')return plan();
 if(path===root+'/method')return method();
 if(path===root+'/doctrine')return doctrines();
 const match=/^\/new-testament\/([a-z0-9-]+)(?:\/(paper|[1-9]\d?)(?:\/([1-5]))?)?$/.exec(path);
 if(!match)return null;
 const [,id,k,day]=match;
 if(id==='doctrine')return !day&&library()[+k-1]?seminar(+k,writing):null;
 const i=nt.findIndex(x=>x.id===id),g=nt[i];
 if(!g)return null;
 if(!k)return book(g,i,writing);
 if(k==='paper')return day?null:paper(g,i,writing,paperLibrary);
 if(+k>g.chapters)return null;
 const n=first(g)+Number(k)-1,w=weeks[n-1],ch=await asset('/companions/'+id+'-'+k+'.json');
 return day?lesson(w,n,+day,ch,asset,gb,writing):outline(w,n,ch);
}
