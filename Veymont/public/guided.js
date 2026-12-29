// A reading is dated on the device that finishes it. Never send the record
// to the reading route, even when reviewing another day in the schedule.
(function(){
 'use strict';
 const get=id=>document.getElementById(id),plan=window.dailyBible;
 const home=get('daily-home'),card=get('daily-card'),article=get('daily-reading'),record=get('daily-record');
 if(!plan||!(home||card||article||record))return;
 const root='/guided/plan',base=root+'/',notice=get('daily-warning')||get('daily-totals');
 function enrolled(){try{return !!localStorage.getItem('veymont-curriculum')}catch{return false}}
 let memory=plan.blank(),failed=false;
 function warn(){
  failed=true;
  if(notice)notice.textContent='This browser can’t save the daily plan. You can still read and answer. Bookmark your place before leaving.';
 }
 function read(){
  if(!failed||record){
   const s=plan.read();
   if(s){memory=s;failed=false}
   else{
    warn();
    if(record){
     memory=plan.blank();
     notice.textContent='Daily readings are unavailable in this browser. Your other study records are shown below.';
    }
   }
  }
  return memory;
 }
 function save(s){
  memory=s;
  if(!failed&&!plan.save(s))warn();
 }
 const dates=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
 const scale=s=>Object.keys(s.done).length;
 const percent=s=>Number((scale(s)*100/1189).toFixed(1))+'%';
 const names=[''];
 if(!home)for(const [name,total] of JSON.parse((card||article||record).dataset.books)){
  for(let i=1;i<=total;i++)names.push((name==='Psalms'?'Psalm':name)+' '+i);
 }
 function range(a,z){
  if(a===z)return names[a];
  const start=names[a].replace(/ \d+$/,''),end=names[z].replace(/ \d+$/,'');
  return names[a]+(start===end?'–'+names[z].slice(end.length+1):' – '+names[z]);
 }
 function label(g){return range(g.a,g.z)}
 function target(a,text,path){a.textContent=text;a.href=path}
 // Diploma study uses a different daily list from the 365-day Bible plan.
 // A completed chapter can leave another reading or a weekly check pending.
 function diplomaReading(n,s,date){
  if(!window.VeymontStudent)return null;
  try{
   const student=window.VeymontStudent.load(),schedule=student.plan;
   const book=JSON.parse(localStorage.getItem('veymont-daybook'));
   const cache=JSON.parse(localStorage.getItem('veymont-portal-day'));
   const selected=book?.settings?.track==='diploma'||schedule?.changed>(book?.revised||0);
   const current=cache?.date===date&&cache.changed===(schedule?.changed||0);
   const ids=schedule?.assignment?.date===date?schedule.assignment.ids:current?cache.ids:null;
   const assigned=Array.isArray(ids)&&ids.includes('r'+n);
   if(!selected&&(!assigned||book?.settings?.track))return null;
   const marks=JSON.parse(localStorage.getItem('veymont-four-years'))?.marks;
   const pending=assigned?ids.filter(k=>typeof k==='string'&&/^r[1-9]\d{0,3}$/.test(k)).map(k=>+k.slice(1))
    .find(i=>i!==n&&i<=1189&&!s.done[i]&&!student.reading[i]&&!marks?.['w'+Math.ceil(i*144/1189)]):null;
   return {pending,done:s.done[n]||student.reading[n]};
  }catch{return null}
 }
 function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
 function saved(s,n){return Boolean(s.done[n])}
 let view=0;
 function list(s,overview,requested){
  const box=get('daily-list');box.textContent='';
  const pos=Math.min(s.pace,Math.max(1,requested||overview.active.day));
  view=pos-((pos-1)%7);
  const date=new Date(overview.today+'T12:00:00');
  if(overview.last)date.setDate(date.getDate()+1);
  for(let day=1;day<view;day++)if(plan.group(s,day).next)date.setDate(date.getDate()+1);
  for(let day=view;day<view+7&&day<=s.pace;day++){
   const g=plan.group(s,day),row=el('a','');
   row.href=base+(g.next||g.a);row.id='scheduled-'+day;
   if(day===overview.active.day)row.setAttribute('aria-current','step');
   let done=0;
   for(let n=g.a;n<=g.z;n++)if(saved(s,n))done++;
   const due=plan.dateKey(date)===overview.today?'Today':date.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
   const status=g.finished?'Complete · '+dates(g.finished):due+(done?' · '+done+' of '+(g.z-g.a+1):'');
   if(g.next)date.setDate(date.getDate()+1);
   row.append(el('small','Day '+day),el('span',label(g)),el('small',status));
   box.appendChild(row);
  }
  const number=get('daily-number');
  number.max=s.pace;number.value=pos;
  get('daily-before').disabled=view===1;get('daily-after').disabled=view+7>s.pace;
  const offline=get('offline-week');
  if(offline)target(offline,'Download '+(view===s.pace?'day '+view:'days '+view+'–'+Math.min(view+6,s.pace))+' for offline study','/guided/week/'+s.pace+'/'+view);
  get('daily-week').hidden=false;
 }
 // Construct the offline copy from a small list of display values. Never
 // serialise a live DOM subtree, storage entry, answer, or progress token.
 function transcriptFile(name,total,lessons,books,practice,days,subjects=[]){
  const clean=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const table=(columns,rows)=>rows.length?
   '<table><thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(([title,...cells])=>'<tr><th scope="row">'+clean(title)+'</th>'+
    cells.map(c=>'<td>'+clean(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Personal study transcript | Veymont</title>
<style>
body{max-width:44rem;margin:auto;padding:clamp(1rem,5vw,3rem);color:#392617;background:#fffcf5;font:1.08rem/1.55 Georgia,serif;overflow-wrap:anywhere}
header{border-block:3px double #ad8e63;padding-block:1.3rem;color:#70351f}h1{font-size:clamp(1.65rem,5vw,2.15rem);margin:.2em 0 0;line-height:1.2}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;margin-block:1.4em;text-align:left}
th,td{padding:.48em .25em;border-bottom:1px solid #c8b997}tbody th{font-weight:normal}tr{break-inside:avoid}
footer{margin-top:1.5rem;border-top:1px solid #ad8e63;padding-top:1rem;font-size:1rem}
@media print{body{color:black;background:white;font-size:11pt;padding:0}header{color:black}th,td{padding:.26em}}
</style></head><body><header>Veymont · School of Scripture<h1>Personal study transcript</h1></header>
<main>${name?'<p><strong>'+clean(name)+'</strong></p>':''}<p>${clean(total)}</p><p>${clean(lessons)}</p>
${table(['Book','Daily','Written','Paper'],books)}
${table(['Subject','Lessons','Best exam','Paper'],subjects)}
${practice?'<p>'+clean(practice)+'</p>':''}
${table(['Reading date','Chapters'],days)}</main>
<footer>${clean(get('transcript-disclaimer').textContent)}</footer></body></html>`;
 }
 // All PDF objects are ASCII. Hex strings keep display values out of the
 // operator stream, and make byte offsets independent of UTF-8 encoding.
 function transcriptPDF(name,total,lessons,books,practice,days,disclaimer,subjects=[]){
  const pages=[],objects=['','<< /Type /Catalog /Pages 2 0 R >>','',
   ...['Helvetica','Times-Bold'].map(f=>`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)];
  const stream=(s,opts='')=>`<< ${opts} /Length ${s.length} >>\nstream\n${s}\nendstream`;
  const hex=s=>Array.from(s,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
  const extra='€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ';
  const ansi=s=>s.replace(/[^ -~\xa0-\xff]/gu,c=>extra.includes(c)?String.fromCharCode(128+extra.indexOf(c)):'?');
  const clean=s=>s.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g,' ').trim();
  // Helvetica widths in thousandths of an em. Reserve a full em for
  // uncommon extended characters, including names with accented letters.
  const widths=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  function wrap(value,width,size){
   const text=clean(value),lines=[],limit=width*1000/size;
   for(let i=0;i<text.length;){
    let end=i,space=i,used=0;
    while(end<text.length){
     if(text[end]===' ')space=end;
     used+=widths[text.charCodeAt(end)-32]||(text[end]==='·'?278:1020);
     if(used>limit)break;
     end++;
    }
    if(end<text.length&&space>i)end=space;
    lines.push(text.slice(i,end));
    i=end+(text[end]===' '?1:0);
   }
   return lines;
  }
  const ink='.21 .16 .12',rust='.48 .22 .13',gold='.69 .54 .34';
  let page,y;
  const put=(s,x,top,size=10,color=ink,font=1)=>page.push(`BT /F${font} ${size} Tf ${color} rg ${x} ${792-top} Td <${hex(ansi(s))}> Tj ET`);
  const rule=(top,weight=.45)=>page.push(`${gold} RG ${weight} w 50 ${792-top} m 562 ${792-top} l S`);
  function start(){
   page=[];pages.push(page);
   put('Veymont',50,52,18,rust,2);
   put('SCHOOL OF SCRIPTURE',455,51,9,rust);
   rule(62,1);rule(65);rule(730);
   y=81;
  }
  function paragraph(s,size=11,color=ink){
   for(const line of wrap(s,512,size)){
    if(y+size+5>720)start();
    put(line,50,y+size,size,color);y+=size+5;
   }
   y+=6;
  }
  // Use the device’s fonts for a name outside WinAnsi. The marked span
  // supplies its UTF-16 text for readers and search, even over the image.
  function drawName(s){
   const canvas=document.createElement('canvas');
   canvas.width=1536;
   const ctx=canvas.getContext('2d');
   const lines=[''];
   ctx.font='15px serif';
   const chars=Intl.Segmenter?Array.from(new Intl.Segmenter().segment(s),v=>v.segment):Array.from(s);
   for(const c of chars){
    if(lines[lines.length-1]&&ctx.measureText(lines[lines.length-1]+c).width>504)lines.push('');
    lines[lines.length-1]+=c;
   }
   const height=24*lines.length;
   canvas.height=3*height;
   ctx.scale(3,3);ctx.fillStyle='white';ctx.fillRect(0,0,512,height);
   ctx.fillStyle='#7a3821';ctx.font='15px serif';ctx.textAlign='left';
   lines.forEach((line,i)=>ctx.fillText(line,3,18+i*24,504));
   const data=hex(atob(canvas.toDataURL('image/jpeg',.97).split(',')[1]))+'>';
   const id=objects.push(stream(data,`/Type /XObject /Subtype /Image /Width 1536 /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode]`))-1;
   const unicode=s.split('').map(c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('');
   page.push(`/Span << /ActualText <feff${unicode}> >> BDC q 512 0 0 ${height} 50 ${792-y-height} cm /Name Do Q BT /F1 14 Tf 3 Tr 50 ${792-y-18} Td (Name) Tj 0 Tr ET EMC`);
   y+=height+6;
   return `/XObject << /Name ${id} 0 R >>`;
  }
  function table(headers,x,rows){
   if(!rows.length)return;
   function heading(){
    page.push(`.97 .94 .88 rg 50 ${792-y-24} 512 24 re f`);
    headers.forEach((label,i)=>put(label,x[i],y+16,11,rust,2));
    y+=24;
   }
   let header=true;
   for(const row of rows){
    const cells=row.map((s,i)=>wrap(s,(x[i+1]||562)-x[i]-9,10));
    const lines=Math.max(1,...cells.map(c=>c.length));
    for(let offset=0;offset<lines;){
     // Keep ordinary rows together. A row longer than a fresh page may split.
     const needed=offset||lines>43?1:lines;
     if(y+(header?24:0)+needed*14+8>720){start();header=true}
     if(header){heading();header=false}
     const count=Math.min(lines-offset,Math.floor((720-y-8)/14));
     cells.forEach((cell,i)=>{
      if(offset&&!i&&cell.length===1)put(cell[0],x[i],y+14);
      cell.slice(offset,offset+count).forEach((line,j)=>put(line,x[i],y+14+j*14));
     });
     y+=count*14+8;offset+=count;rule(y,.3);
    }
   }
   y+=16;
  }
  start();
  put('Personal study transcript',50,y+22,26,ink,2);y+=38;
  name=clean(name);
  const image=Array.from(name).some(c=>c.charCodeAt(0)>255&&!extra.includes(c))?drawName(name):'';
  if(name&&!image)paragraph(name,15,rust);
  paragraph(total,10);paragraph(lessons,10);y+=6;
  table(['Book','Daily','Written','Paper'],[59,257,369,481],books);
  table(['Subject','Lessons','Best exam','Paper'],[59,257,369,481],subjects);
  if(practice){paragraph(practice,10);y+=6}
  table(['Reading date','Chapters'],[59,173],days);
  const note=wrap(disclaimer,425,9);
  if(note.length>2)paragraph(disclaimer,9,rust);
  const kids=pages.map((p,i)=>{
   page=p;
   if(note.length<=2)note.forEach((line,j)=>put(line,50,749+j*12,9,rust));
   put(`Page ${i+1} of ${pages.length}`,492,749,9,rust);
   const content=objects.push(stream(p.join('\n')))-1;
   objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> ${i?'':image} >> /Contents ${content} 0 R >>`);
   return (content+1)+' 0 R';
  });
  objects[2]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`;
  let pdf='%PDF-1.4\n',xref='0000000000 65535 f \n';
  for(let i=1;i<objects.length;i++){
   xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';
   pdf+=`${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  return new Blob([pdf,`xref\n0 ${objects.length}\n${xref}trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`],{type:'application/pdf'});
 }

 function courseMarks(){
  try{return String(document.cookie||'').split(/;\s*/).filter(mark=>/^vm_(books|place)=/.test(mark)).sort().join(';')}
  catch{return ''}
 }
 const marks=record?courseMarks():'';
 function ledger(s,overview,readings){
  const panel=get('transcript');
  if(!panel)return;
  panel.hidden=false;
  const rows=get('transcript-rows'),select=get('certificate-book'),old=select.value;
  rows.textContent='';select.textContent='';
  const certificates=new Map(),books=[];
  function add(title,stamps){
   stamps.sort();
   const last=stamps[stamps.length-1];
   const span=stamps[0]===last?dates(stamps[0]):dates(stamps[0])+' – '+dates(last);
   certificates.set(title,stamps.length.toLocaleString('en-US')+(stamps.length===1?' chapter':' chapters')+' · '+span);
   select.appendChild(el('option',title));
  }
  if(overview.complete)add('Through the Bible · 66 books',Object.values(s.done));
  let offset=0,written=0,papers=0;
  for(const [id,name,size,studies,paper] of JSON.parse(panel.dataset.ledger)){
   const stamps=Array.from({length:size},(_,i)=>s.done[offset+i+1]).filter(Boolean);
   offset+=size;written+=studies;if(paper)papers++;
   if(stamps.length===size)add(name,stamps);
   if(!studies&&!paper&&!stamps.length)continue;
   const tr=el('tr',''),book=el('th',''),link=el('a',name);
   book.scope='row';link.href='/courses/'+id;book.appendChild(link);
   const cells=[failed?'Unavailable':stamps.length+' / '+size,studies+' / '+size,paper?'Done':'—'];
   books.push([name,...cells]);
   tr.append(book,...cells.map(text=>el('td',text)));
   rows.appendChild(tr);
  }
  const stats=plan.transcript,seminars=Number(document.body.dataset.done)||0;
  const subjects=[],subjectTitles=new Set();
  const academicRows=get('transcript-term-rows');
  if(academicRows&&panel.dataset.academicList&&window.academicProgress){
   academicRows.textContent='';
   const list=JSON.parse(panel.dataset.academicList);
   let done=0,terms=0,termComplete=0,seminaryDone=0,seminaryComplete=0;
   let languages=0,languageDone=0,languageComplete=0;
   for(const [id,slug,name] of list){
    const advanced=/^s[1-6]$/.test(id),language=/^l[1-3]$/.test(id);
    if(language)languages++;
    else if(!advanced)terms++;
    const result=window.academicProgress(id);
    if(!result)continue;
    const {count,score,paper,complete}=result;
    if(!count&&!score&&!paper&&!result.practice)continue;
    if(language){languageDone+=count;if(complete)languageComplete++}
    else if(advanced){seminaryDone+=result.total;if(complete)seminaryComplete++}
    else{done+=count;if(complete)termComplete++}
    const row=[name,advanced?count+'/6 · '+(result.practice?'Practicum done':'Practicum due'):count+(language?' / 12':' / 16'),score?score+' / 8':'—',!language&&paper?'Done':'—'];
    subjects.push(row);
    const tr=el('tr',''),th=el('th',''),a=el('a',name);
    th.scope='row';a.href=(language?'/languages/':advanced?'/seminary/':'/topics/')+slug;th.appendChild(a);
    tr.append(th,...row.slice(1).map(cell=>el('td',cell)));academicRows.appendChild(tr);
    if(complete){
     subjectTitles.add(name);
     certificates.set(name,language?'12 lessons · Exam '+score+' of 8':advanced?'Six cases · Exam '+score+' of 8 · Paper and practicum':'16 lessons · Exam '+score+' of 8 · Independent research paper');
     select.appendChild(el('option',name));
    }
   }
   for(const row of window.testamentRecord?.()||[]){
    subjects.push(row);
    const tr=el('tr',''),th=el('th',''),a=el('a',row[0]);
    th.scope='row';a.href='/new-testament/plan';th.appendChild(a);
    tr.append(th,...row.slice(1).map(cell=>el('td',cell)));academicRows.appendChild(tr);
   }
   get('transcript-subjects').hidden=!subjects.length;
   get('term-tally').textContent=done+' of '+terms*16+' lessons · '+termComplete+' of '+terms+' subjects complete';
   if(get('sem-tally'))get('sem-tally').textContent=seminaryDone+' of 54 requirements · '+seminaryComplete+' of 6 courses complete';
   if(get('lang-tally'))get('lang-tally').textContent=languageDone+' of '+languages*12+' lessons · '+languageComplete+' of '+languages+' courses complete';
  }
  const any=Boolean(subjects.length||books.length||stats?.guided||stats?.partial||seminars);
  const empty=get('transcript-empty');
  empty.hidden=any;
  empty.textContent=failed||stats?.guided===null?
   'Some study records could not be read. Check that this browser allows site storage, then reopen your study record.':
   'No work to export in this browser yet. Answer a guided question or finish a daily reading, chapter study or seminar lesson. If your progress is on another device, see how to bring it here below.';
  get('transcript-controls').hidden=!any;
  get('transcript-copy').hidden=!any;
  const total=any?
   'As of '+dates(overview.today)+' · '+(failed?'Daily readings unavailable':scale(s)+' of 1,189 daily readings')+' · '+written+' of 1,189 written chapter studies · '+papers+' of 66 final papers':
   'Your completed readings and studies will appear here.';
  const lessons=(stats&&stats.guided!==null?stats.guided+' of '+stats.total+' guided lessons':'Guided lesson count unavailable')+
   ' · '+seminars+' of '+document.body.dataset.count+' seminar lessons'+
   (stats?.partial?' · '+stats.partial+' guided '+(stats.partial===1?'lesson':'lessons')+' in progress':'');
  const practice=stats&&(stats.asked||stats.retries||stats.help)?
   'Daily and guided practice · '+(stats.asked?stats.right+' of '+stats.asked+' correct on the first try':'No first answers recorded')+
   ' · '+stats.retries+(stats.retries===1?' retry':' retries')+' · '+stats.help+(stats.help===1?' walkthrough':' walkthroughs')+
   '. Only recorded attempts are included.':'';
  get('transcript-total').textContent=total;
  get('transcript-lessons').textContent=lessons;
  get('transcript-books').hidden=!books.length;
  get('save-transcript').disabled=get('print-transcript').disabled=!any;
  const student=get('certificate-student'),who=get('transcript-name'),status=get('transcript-status');
  const scores=get('include-practice'),dated=get('include-dates');
  scores.disabled=!practice;dated.disabled=!readings.length;
  if(!practice)scores.checked=false;
  if(!readings.length)dated.checked=false;
  const selectedPractice=()=>scores.checked?practice:'';
  const selectedDates=()=>dated.checked?readings:[];
  const name=()=>student.value.trim().slice(0,90);
  function showName(){
   who.textContent=name();who.hidden=!who.textContent;
  }
  function showOptions(){
   const score=get('transcript-practice'),days=get('transcript-days');
   score.textContent=selectedPractice();score.hidden=!selectedPractice();
   days.textContent='';get('transcript-dates').hidden=!selectedDates().length;
   for(const [date,passage] of selectedDates()){
    const tr=el('tr',''),th=el('th',date);th.scope='row';
    tr.append(th,el('td',passage));days.appendChild(tr);
   }
  }
  student.oninput=showName;scores.onchange=dated.onchange=showOptions;
  showName();showOptions();
  get('certificate-tip').hidden=Boolean(certificates.size);
  get('certificate-tools').hidden=!certificates.size;
  if(certificates.has(old))select.value=old;
  function current(){
   if(courseMarks()===marks)return true;
   status.textContent='Your course marks have changed. Reload this page for a current transcript.';
   return false;
  }
  // A real link keeps navigation in the original tap. No delayed popup,
  // document.write, upload or programmatic download is needed to read a PDF.
  const pdf=get('open-transcript'),share=get('share-transcript');
  pdf.href='#transcript';
  const filename='Veymont-transcript-'+overview.today;
  const makePDF=()=>transcriptPDF(name(),total,lessons,books,selectedPractice(),selectedDates(),get('transcript-disclaimer').textContent,subjects);
  const pdfError=()=>{status.textContent='This browser could not open the PDF. Try Print transcript or download the HTML copy.'};
  share.hidden=true;
  try{
   if(any&&navigator.share&&navigator.canShare({files:[new File(['%PDF-1.4'],filename+'.pdf',{type:'application/pdf'})]}))share.hidden=false;
  }catch{/* The PDF link also works without file sharing. */}
  pdf.onclick=event=>{
   if(!any||!current()){event.preventDefault();return}
   try{
    const url=URL.createObjectURL(makePDF());
    pdf.href=url;
    status.textContent='Your PDF opens in another tab. On iPhone, tap Share, then Save to Files.';
    setTimeout(()=>{if(pdf.href===url)pdf.href='#transcript';URL.revokeObjectURL(url)},120000);
    // Keep subsequent long-press or keyboard actions from reusing a private copy.
    setTimeout(()=>{if(pdf.href===url)pdf.href='#transcript'},0);
   }catch{event.preventDefault();pdfError()}
  };
  share.onclick=async()=>{
   if(!any||!current())return;
   try{
    const file=new File([makePDF()],filename+'.pdf',{type:'application/pdf'});
    await navigator.share({files:[file]});
    status.textContent='The share sheet has closed.';
   }catch(error){
    status.textContent=error?.name==='AbortError'?'Sharing cancelled.':'Sharing is unavailable. Choose Open PDF to save a copy.';
   }
  };
  get('save-transcript').onclick=()=>{
   if(!any||!current())return;
   let url,link;
   try{
    const html=transcriptFile(name(),total,lessons,books,selectedPractice(),selectedDates(),subjects);
    const blob=new Blob([html],{type:'text/html;charset=utf-8'});
    if(window.offerLocalFile){
     window.offerLocalFile(get('save-transcript'),blob,filename+'.html','transcript (HTML)');
     status.textContent='Tap the download link to save your transcript, or choose Open PDF.';
     return;
    }
    url=URL.createObjectURL(blob);
    link=el('a','');link.href=url;link.download=filename+'.html';
    document.body.appendChild(link);link.click();
    status.textContent='Your transcript is ready. Open the downloaded file in a browser to read it offline.';
   }catch{status.textContent='This browser could not download the transcript. Try Print transcript and save a PDF.'}
   finally{
    link?.remove();
    if(url)setTimeout(()=>URL.revokeObjectURL(url),30000);
   }
  };
  const clear=()=>{
   document.body.classList.remove('print-ledger','print-award');
   get('certificate-copy').hidden=true;
   get('certificate-name').textContent='';
  };
  window.onafterprint=clear;
  get('print-transcript').onclick=()=>{
   if(!any||!current())return;
   showName();showOptions();
   clear();document.body.classList.add('print-ledger');window.print();
  };
  get('print-certificate').onclick=()=>{
   const title=select.value;
   if(!certificates.has(title)||!current())return;
   clear();get('certificate-name').textContent=name();
   if(get('certificate-kind'))get('certificate-kind').textContent=subjectTitles.has(title)?'Independent study of the King James Bible':'Daily study of the King James Bible';
   get('certificate-title').textContent=title;get('certificate-dates').textContent=certificates.get(title);
   get('certificate-copy').hidden=false;
   document.body.classList.add('print-award');window.print();
  };
 }

 function history(s,overview){
  get('bar-readings').value=scale(s);
  get('rec-readings').textContent=failed?'Unavailable':scale(s).toLocaleString('en-US')+' of 1,189 · '+percent(s);
  get('daily-completed').textContent=failed?'Unavailable':scale(s)+' / 1,189';
  const rows=get('daily-history');rows.textContent='';
  const days=new Map(),readings=[];
  for(const [i,stamp] of Object.entries(s.done)){
   if(!days.has(stamp))days.set(stamp,[]);
   days.get(stamp).push(+i);
  }
  if(!failed)get('daily-totals').textContent=(overview.complete?'All 66 books complete. ':overview.last?'Today’s work is complete. ':'')+overview.count+' of '+s.pace+' scheduled days complete · '+days.size+' calendar '+(days.size===1?'day':'days')+' with readings.';
  if(!days.size)rows.textContent=failed?'Reading dates unavailable.':'Your first finished chapter will appear here.';
  for(const stamp of [...days.keys()].sort().reverse()){
   const row=el('p',''),indices=days.get(stamp),passages=[];
   row.dataset.match=[stamp,dates(stamp),...indices.map(i=>names[i])].join('|').toLowerCase();
   row.appendChild(el('strong',dates(stamp)+' '));
   for(let i=0;i<indices.length;i++){
    const a=indices[i];
    while(indices[i+1]===indices[i]+1)i++;
    const aTag=el('a',range(a,indices[i]));aTag.href=base+a;
    passages.push(aTag.textContent);
    if(a!==indices[0])row.append(', ');
    row.appendChild(aTag);
   }
   rows.appendChild(row);
   readings.push([dates(stamp),passages.join(', ')]);
  }
  const search=get('rec-search');
  if(search){
   const filter=()=>{
    const term=search.value.trim().toLowerCase().replace(/^psalms\b/,'psalm');
    let shown=0;
    for(const row of rows.children){
     const items=row.dataset.match.split('|');
     row.hidden=!items.some(item=>/ \d+$/.test(term)?item===term:item.includes(term));
     if(!row.hidden)shown++;
    }
    get('rec-hits').textContent=term?(shown===1?'One matching date':shown+' matching dates'):'';
   };
   search.oninput=filter;filter();
  }
  ledger(s,overview,readings.reverse());
 }
 let today='';
 function refresh(){
  const s=read(),o=plan.overview(s),g=o.active;
  today=o.today;
  if(home){
   target(home,'Today’s study','/my-study');
   return;
  }
  if(record){history(s,o);return}
  if(card){
   get('daily-date').textContent=dates(o.today)+' · Day '+g.day+' of '+s.pace;
   get('daily-range').textContent=o.complete?'Genesis to Revelation complete':o.last?'Today’s reading is complete':label(g);
   get('daily-copy').textContent=o.complete?'You’ve studied all 1,189 chapters. Every reading is open for review.':(get('daily-plan')?'Read each chapter, then answer one question. ':'Follow the whole Bible, one day at a time. ')+(scale(s)?percent(s)+' complete.':'No writing required.');
   if(o.last&&o.next){
    const copy=get('daily-copy'),next=el('a',names[o.next.next]);
    next.href=base+o.next.next;
    copy.textContent=label(g)+' · Your next reading is ';
    copy.append(next,'.');
   }
   const go=get('daily-go');
   if(o.last||o.complete)target(go,'Review '+names[g.a],base+g.a);
   else target(go,(scale(s)?'Continue with ':'Begin ')+names[g.next],base+g.next);
   if(get('daily-plan')){
    get('daily-pace').value=s.pace;
    get('daily-pace').parentElement.hidden=false;
    get('daily-meter').value=scale(s);
    get('daily-percent').textContent=scale(s).toLocaleString('en-US')+' of 1,189 chapters · '+percent(s);
    list(s,o,view);
    for(const item of document.querySelectorAll('.daily-chapters [data-chapter]')){
     const done=saved(s,item.dataset.chapter);
     item.classList.toggle('complete',done);
     item.setAttribute('aria-label',names[item.dataset.chapter]+(done?', complete':''));
    }
   }
   return;
  }
  const n=+article.dataset.n,day=plan.day(s,n),group=plan.group(s,day);
  get('daily-place').textContent='Day '+day+' of '+s.pace+' · Reading '+(n-group.a+1)+' of '+(group.z-group.a+1)+(s.done[n]?' · Completed '+dates(s.done[n]):'');
  const result=get('daily-result'),line=get('daily-next-line'),go=get('daily-continue'),extra=get('daily-extra');
  if(failed){
   result.textContent='Reading finished';
   line.textContent='Your browser could not record this chapter. Bookmark the next reading to continue later.';
   if(n<1189)target(go,'Read '+names[n+1],base+(n+1));
   else{line.textContent='You’ve reached the end of Revelation. This visit could not be saved.';target(go,'Back to the plan',root)}
   target(extra,'All readings',root+'#schedule');return;
  }
  const diploma=diplomaReading(n,s,o.today);
  const scheduleLink=article.querySelector?.('.daily-links a[href$="#schedule"],.daily-links a[href$="#today"]');
  if(scheduleLink)target(scheduleLink,diploma?'My diploma plan':'My schedule',diploma?'/my-study/portal#today':root+'#schedule');
  if(diploma){
   get('daily-place').textContent='Independent diplomas · '+names[n]+(diploma.done?' · Completed':'');
   result.textContent=names[n]+' complete';
   if(diploma.pending){
    line.textContent='Your next diploma reading is '+names[diploma.pending]+'.';
    target(go,'Read '+names[diploma.pending],base+diploma.pending);
    target(extra,'Student portal','/my-study/portal#today');
   }else{
    line.textContent='Check your diploma plan for any remaining assignments or weekly confirmation.';
    target(go,'Return to my diploma plan','/my-study/portal#today');
    target(extra,'My Study','/my-study#daybook');
   }
   return;
  }
  if(o.complete){
   result.textContent='You’ve finished the whole Bible';
   line.textContent='All 66 books and 1,189 chapters. Revisit any passage whenever you like.';
   target(go,'See my study record','/my-stats');target(extra,'My schedule',root);return;
  }
  if(group.next){
   result.textContent=names[n]+' complete';
   const left=[];
   for(let i=group.a;i<=group.z;i++)if(!s.done[i])left.push(names[i]);
   line.textContent='Still to read on day '+day+' · '+left.join(' · ');
   target(go,'Read '+names[group.next],base+group.next);target(extra,'My schedule',root);
  }else{
   result.textContent=group.finished===o.today?'Today’s work is complete':'Day '+day+' complete';
   line.textContent=label(group)+' · '+(failed?'Completed here.':'Completed '+dates(group.finished)+'.')+' Your next reading is '+names[o.next.next]+'.';
   if(enrolled()){result.textContent='Today’s reading is complete';target(go,'Check my assignments',root+'#school');target(extra,'Read ahead',base+o.next.next);return}
   target(go,'Return to My Study','/my-study');target(extra,'Read ahead',base+o.next.next);
  }
 }
 if(get('daily-plan')){
  get('daily-pace').onchange=e=>{
   const s=read();s.pace=+e.target.value;view=0;save(s);refresh();
  };
  function go(day){
   const s=read(),o=plan.overview(s);list(s,o,day);
   const link=get('scheduled-'+(day||o.active.day));
   if(link){link.focus({preventScroll:true});link.scrollIntoView({block:'nearest'})}
  }
  get('daily-before').onclick=()=>go(view-7);
  get('daily-after').onclick=()=>go(view+7);
  get('daily-now').onclick=()=>go(0);
  get('daily-jump').onsubmit=e=>{e.preventDefault();go(+get('daily-number').value)};
 }
 if(article){
  const n=+article.dataset.n,box=get('check'),right=+box.dataset.answer,feedback=get('daily-feedback');
  const choices=box.querySelector('.guided-options'),buttons=[...choices.querySelectorAll('button')];
  const help=get('daily-help'),answer=get('daily-answer');
  let tried=false;
  function choose(ix,assisted){
   if(!answer.hidden)return;
   const correct=ix===right;
   document.dispatchEvent(new CustomEvent('guided-attempt',{detail:{n:5000+n,correct,first:!tried,assisted}}));
   tried=true;
   buttons.forEach((button,j)=>{
    button.setAttribute('aria-pressed',String(j===ix));
    button.classList.toggle('guided-yes',correct&&j===ix);
    button.classList.toggle('guided-retry',!correct&&j===ix);
    if(correct)button.disabled=true;
   });
   if(!correct){feedback.textContent='Have another look. Open the hint for the verse, then try again.';return}
   const s=read();
   if(!s.done[n]){s.done[n]=plan.dateKey(new Date());save(s)}
   if(window.VeymontStudent){
    try{
     if(window.VeymontStudent.load().plan)window.VeymontStudent.save({reading:{[n]:Date.now()}});
    }catch{warn()}
   }
   refresh();help.hidden=true;answer.hidden=false;
   feedback.classList.add('guided-explained');
   feedback.textContent=(assisted?'Let’s read it together. ':'That’s right. ')+get('daily-result').textContent+'.';
   feedback.tabIndex=-1;feedback.focus({preventScroll:true});
   feedback.scrollIntoView({block:'start'});
  }
  buttons.forEach((b,j)=>{b.onclick=()=>choose(j,false)});
  help.onclick=()=>choose(right,true);choices.hidden=false;help.hidden=false;
 }
 refresh();
 if(record&&get('transcript')){
  const followTranscript=()=>{
   if(location.hash!=='#transcript')return;
   const panel=get('transcript');
   panel.open=true;
   // WebKit can resolve the fragment before a disclosure has laid out its content.
   const reveal=()=>{if(panel.open&&location.hash==='#transcript')panel.scrollIntoView?.({block:'start'})};
   if(window.requestAnimationFrame)window.requestAnimationFrame(reveal);else reveal();
  };
  followTranscript();window.addEventListener('hashchange',followTranscript);
  window.addEventListener('pageshow',followTranscript);
  window.addEventListener('pagehide',()=>{
   get('certificate-student').value='';
   get('transcript-name').textContent=get('certificate-name').textContent='';
   get('include-practice').checked=get('include-dates').checked=false;
   get('transcript-status').textContent='';
   get('open-transcript').href='#transcript';
  });
 }
 function checkDate(){
  if(!document.hidden&&today!==plan.dateKey(new Date())){view=0;refresh()}
 }
 document.addEventListener('visibilitychange',checkDate);
 window.addEventListener('focus',checkDate);
 window.setInterval(checkDate,60000);
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{
  if(e.key===null||e.key==='veymont-curriculum'||e.key===plan.key||
    (article&&['veymont-student','veymont-portal-day','veymont-daybook','veymont-four-years'].includes(e.key))||
    (record&&['veymont-guided','veymont-record','veymont-academics'].includes(e.key)))refresh();
 });
})();

// A practice record contains the last lesson and the number of questions
// understood in each. Attempts and choices stay on the page.
(function(){
 'use strict';
 const get=id=>document.getElementById(id);
 const shelf=get('guided-shelf'),lesson=get('guided-lesson'),storeKey='veymont-guided';
 if(!shelf&&!lesson)return;
 const size=Number((shelf||lesson).dataset.size);
 const notice=get('guided-storage');
 let memory={last:1,lessons:{}},unavailable=false;
 function warn(){
  unavailable=true;
  notice.textContent='You can keep studying, but this browser could not save your place. Bookmark this page to return.';
 }
 function load(){
  if(unavailable)return memory;
  try{
   const raw=localStorage.getItem(storeKey);
   if(raw===null)return {last:1,lessons:{}};
   const rec=JSON.parse(raw);
   if(!rec||!Number.isInteger(rec.last)||rec.last<1||!rec.lessons||typeof rec.lessons!=='object'||Array.isArray(rec.lessons))throw new Error();
   return rec;
  }catch{warn();return memory}
 }
 const count=(state,id)=>[1,2,3].includes(state.lessons[id])?state.lessons[id]:0;
 function statistics(state){
  let done=0,first=0;
  for(let i=1;i<=size;i++){
   if(count(state,i)===3)done++;else if(!first)first=i;
  }
  return {done,first};
 }
 if(shelf){
  const bookFilter=get('lesson-book'),finder=get('lesson-finder'),search=get('lesson-search'),pending=get('lesson-unfinished');
  const normalize=s=>s.toLowerCase().replace(/[’']/g,'').replace(/[–—]/g,'-').replace(/\b(psalm)s\b/g,'$1').replace(/\s+/g,' ').trim();
  const units=[...shelf.querySelectorAll('.guided-unit')].map(unit=>({
   unit,lessons:[...unit.querySelectorAll('[data-lesson]')].map(link=>{
    const ref=normalize(link.querySelector('small').textContent);
    const [,book,ch,first,last=first]=ref.match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/);
    const title=normalize(unit.querySelector('h2').textContent+' '+link.dataset.title);
    return {link,book,ch,first:+first,last:+last,title};
   })
  }));
  function matches(item,q){
   if(!q)return true;
   if(/^\d+$/.test(q))return q===item.link.dataset.lesson;
   const m=q.match(/^(.+?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/);
   if(m&&item.book.startsWith(m[1])){
    if(item.ch!==m[2])return false;
    if(!m[3])return true;
    const end=+(m[4]||m[3]);
    return end>=+m[3]&&+m[3]<=item.last&&end>=item.first;
   }
   return item.book.includes(q)||item.title.includes(q);
  }
  const tools=get('lesson-tools'),all=get('lesson-all'),pager=get('lesson-pager');
  const references=search.dataset?.passages?JSON.parse(search.dataset.passages):null;
  const batch=2;
  let page=0,expanded=false,groups=[],total=0;
  function passageLink(query,book){
   const links=get('lesson-reading');
   if(!references||!links)return false;
   links.hidden=true;
   const ref=query.match(/^(.+?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/);
   if(!ref)return false;
   const candidates=Array.from(bookFilter.options).slice(1).map((entry,i)=>({name:normalize(entry.textContent),i}));
   const exact=candidates.find(item=>item.name===ref[1]);
   const close=candidates.filter(item=>item.name.startsWith(ref[1]));
   const chosen=exact||(close.length===1?close[0]:null);
   if(!chosen||book&&chosen.name!==book)return false;
   const [id,lengths]=references.chapters[chosen.i],c=+ref[2],a=+ref[3],z=+(ref[4]||ref[3]);
   if(!lengths[c-1]||ref[3]&&(!a||z<a||z>lengths[c-1]))return false;
   const chapter='/bible/'+id+'/'+c;
   const name=id==='psalms'?'Psalm':bookFilter.options[chosen.i+1].textContent;
   const range=ref[3]?a+(a===z?'':'-'+z):'';
   const bible=get('lesson-bible'),daily=get('lesson-daily'),watch=get('lesson-watch');
   bible.href=chapter+(range?'#v'+range:'');
   bible.textContent='Read '+name+' '+c+(range?':'+range.replace('-','–'):'');
   const n=references.chapters.slice(0,chosen.i).reduce((sum,b)=>sum+b[1].length,c);
   daily.href='/guided/plan/'+n;
   watch.hidden=!a||!references.entries.some(key=>{
    const [b,number,span]=key.split('/');
    if(b!==id||+number!==c)return false;
    if(!span)return true;
    const [first,last=first]=span.split('-').map(Number);
    return a>=first&&a<=last;
   });
   if(!watch.hidden)watch.href=chapter+'#watch-v'+a;
   links.hidden=false;
   return true;
  }
  function draw(){
   const pages=Math.ceil(groups.length/batch);
   page=Math.max(0,Math.min(pages-1,page));
   const canPage=pages>1&&total>15;
   const paged=!!pager&&!expanded&&canPage;
   let start=0,shown=0;
   groups.forEach(({unit,count},index)=>{
    unit.hidden=paged&&Math.floor(index/batch)!==page;
    if(!unit.hidden)shown+=count;
    else if(index<page*batch)start+=count;
   });
   get('lesson-status').textContent=!total?(get('lesson-reading')?.hidden===false?'No short lessons match. Open the passage or its daily reading above.':'No short lessons match. Try a different passage or clear the filters.'):
    paged?'Lessons '+(start+1)+'–'+(start+shown)+' of '+total:total+(total===1?' lesson':' lessons')+' shown';
   if(!pager)return;
   tools.hidden=false;
   all.hidden=!canPage;
   all.textContent=expanded?'Show fewer lessons':'Show all '+total+' lessons';
   pager.hidden=!paged;
   get('lesson-prev').disabled=page===0;
   get('lesson-next').disabled=page>=pages-1;
   get('lesson-page').textContent='Page '+(page+1)+' of '+pages;
  }
  function filter(){
   const input=normalize(search.value),book=normalize(bookFilter.value);
   const q=book&&/^\d+(?:\s*:|$)/.test(input)?book+' '+input:input;
   groups=[];total=0;
   for(const {unit,lessons} of units){
    let count=0;
    for(const item of lessons){
     const show=(!book||item.book===book)&&matches(item,q)&&(!pending.checked||!item.link.classList.contains('guided-done'));
     item.link.parentElement.hidden=!show;
     if(show)count++;
    }
    unit.hidden=!count;
    if(count)groups.push({unit,count});
    total+=count;
   }
   const reading=passageLink(q,book);
   get('lesson-path').hidden=!!total||reading;
   get('lesson-reset').hidden=!book&&!search.value&&!pending.checked;
   draw();
  }
  function clearAnchor(){
   if(/^#unit-\d+$/.test(location.hash)&&window.history?.replaceState)
    window.history.replaceState(window.history.state,'',location.pathname+location.search);
  }
  function restart(){
   page=0;expanded=false;clearAnchor();filter();
  }
  function clearFilters(){
   bookFilter.value='';search.value='';pending.checked=false;
  }
  search.addEventListener('input',restart);
  bookFilter.addEventListener('change',restart);
  pending.addEventListener('change',restart);
  get('lesson-reset').addEventListener('click',()=>{
   clearFilters();restart();search.focus();
  });
  finder.hidden=false;
  function reveal(unit){
   unit.scrollIntoView({block:'start'});
   const title=unit.querySelector('h2');
   title.tabIndex=-1;title.focus({preventScroll:true});
  }
  if(pager){
   function turn(delta){
    page+=delta;clearAnchor();draw();
    const group=groups[page*batch];
    if(group)reveal(group.unit);
   }
   get('lesson-prev').addEventListener('click',()=>turn(-1));
   get('lesson-next').addEventListener('click',()=>turn(1));
   all.addEventListener('click',()=>{
    expanded=!expanded;page=0;clearAnchor();draw();
   });
  }
  function followBooks(){
   const path=get('by-book');
   if(path&&location.hash==='#by-book'){path.open=true;path.scrollIntoView({block:'start'})}
   const match=location.hash.match(/^#unit-([1-9]\d*)$/);
   if(!pager||!match||!units[+match[1]-1])return;
   const target=units[+match[1]-1].unit;
   clearFilters();expanded=false;page=Math.floor((+match[1]-1)/batch);
   filter();reveal(target);
  }
  window.addEventListener('hashchange',followBooks);

  function update(){
   const state=load(),{done,first}=statistics(state),last=state.last;
   let target=first;
   if(last<=size){
    if(count(state,last)<3)target=last;
    else if(last<size&&count(state,last+1)<3)target=last+1;
   }
   const link=get('guided-resume');
   const path=get('by-book');
   if(path){
    let booksDone=0,completed=0,next=null;
    const bookLinks=path.querySelectorAll('[data-first]');
    for(const anchor of bookLinks){
     const start=Number(anchor.dataset.first);
     let finished=0,n=0;
     for(let i=start;i<start+5;i++){
      if(count(state,i)===3)finished++;
      else if(!n)n=i;
     }
     if(!n)booksDone++;
     completed+=finished;
     anchor.href='/guided/'+(n||start);
     anchor.querySelector('span').textContent=finished===5?'Complete':finished+' of 5';
     if(n&&!next)next={n,name:anchor.firstChild.textContent};
    }
    const size=bookLinks.length*5;
    get('path-count').textContent=' · '+booksDone+' of '+bookLinks.length+' complete';
    get('path-summary').textContent=completed+' of '+size+' lessons · '+Number((completed*100/size).toFixed(1))+'%';
    const start=get('path-resume');
    start.href='/guided/'+(next?.n||1);
    start.textContent=!next?'All books complete · Revisit Genesis':!completed?'Start with Genesis':'Continue · '+next.name;
   }
   get('guided-count').textContent=done+' of '+size+' lessons complete';
   get('guided-meter').value=done;
   link.textContent=!target?'Review the first lesson':target===1&&!done&&!count(state,1)?'Begin the first lesson':'Continue with lesson '+target;
   link.href='/guided/'+(target||1);
   shelf.querySelectorAll('.guided-unit').forEach(unit=>{
    let completed=0;
    const links=unit.querySelectorAll('[data-lesson]');
    links.forEach(a=>{
     const progress=count(state,+a.dataset.lesson);
     if(progress===3)completed++;
     a.querySelector('.state').textContent=progress===3?'Complete':progress?'Resume':'Open';
     a.classList.toggle('guided-done',progress===3);
    });
    unit.querySelector('[data-unit-progress]').textContent=completed?' · '+completed+' of '+links.length:'';
   });
   filter();
  }
  update();followBooks();window.addEventListener('pageshow',update);
  window.addEventListener('storage',e=>{if(e.key===storeKey||e.key===null)update()});
  return;
 }
 const n=+lesson.dataset.number,work=get('guided-work'),finish=get('guided-finish');
 const panels=[...work.querySelectorAll('.guided-question')];
 function save(progress){
  const state=load();state.last=n;
  if(progress)state.lessons[n]=Math.max(progress,count(state,n));
  memory=state;
  try{if(!unavailable)localStorage.setItem(storeKey,JSON.stringify(state))}catch{warn()}
  return state;
 }
 function show(i,focus){
  const end=i===panels.length;
  panels.forEach((el,j)=>{el.hidden=i!==j});
  finish.hidden=!end;
  if(end){
   const state=load(),{done}=statistics(state);
   const complete=done===size;
   get('guided-summary').textContent=unavailable?'':complete?'You’ve finished all '+size+' lessons. Revisit any passage whenever you like.':done+' of '+size+' lessons complete. This is a good place to pause.';
   const skip=lesson.querySelector('.guided-exits a:last-child');
   if(n<size)skip.hidden=true;
  }
  if(focus){
   const heading=(end?finish:panels[i]).querySelector('h2');
   heading.focus({preventScroll:true});
   if(window.matchMedia('(max-width: 800px)').matches||heading.getBoundingClientRect().top<0)work.scrollIntoView({block:'start'});
  }
 }
 panels.forEach((panel,i)=>{
  const options=[...panel.querySelectorAll('.guided-options button')],answer=+panel.dataset.answer;
  const feedback=panel.querySelector('.guided-feedback'),reveal=panel.querySelector('.guided-reveal'),next=panel.querySelector('.guided-next');
  function choose(index,assisted){
   const right=index===answer;
   document.dispatchEvent(new CustomEvent('guided-attempt',{detail:{n,correct:right,first:!panel.dataset.tried,assisted}}));
   panel.dataset.tried='true';
   options.forEach((button,j)=>{
    button.setAttribute('aria-pressed',String(index===j));
    button.classList.toggle('guided-yes',right&&index===j);
    button.classList.toggle('guided-retry',!right&&index===j);
    if(right)button.disabled=true;
   });
   const lead=assisted?'Answer '+'ABC'[answer]+'. ':right?'That’s right. ':'Look again. ';
   feedback.textContent=lead+options[index].dataset.reason+(right?'':' Try another answer.');
   feedback.classList.toggle('guided-explained',right);
   if(right){
    save(i+1);reveal.hidden=true;next.hidden=false;
    if(!unavailable)notice.textContent='Saved in this browser.';
    next.focus({preventScroll:true});
   }
   const bottom=(right?next:feedback).getBoundingClientRect().bottom;
   if(bottom>window.innerHeight-16) (right?next:feedback).scrollIntoView({block:'nearest'});
  }
  options.forEach((button,j)=>{button.onclick=()=>choose(j,false)});
  reveal.onclick=()=>choose(answer,true);
  next.onclick=()=>show(i+1,true);
 });
 get('guided-again').onclick=()=>{
  panels.forEach(panel=>{
   delete panel.dataset.tried;
   panel.querySelector('details').open=false;
   panel.querySelector('.guided-feedback').textContent='';
   panel.querySelector('.guided-reveal').hidden=false;
   panel.querySelector('.guided-next').hidden=true;
   panel.querySelectorAll('.guided-options button').forEach(b=>{
    b.disabled=false;b.setAttribute('aria-pressed','false');b.classList.remove('guided-yes','guided-retry');
   });
  });
  if(n<size)lesson.querySelector('.guided-exits a:last-child').hidden=false;
  if(!unavailable)notice.textContent='Review as often as you like. Your completion is saved.';
  show(0,true);
 };
 const state=save(0);
 work.hidden=false;
 show(count(state,n),false);
})();

// Living School calendar
// Treat ISO dates as calendar days. UTC arithmetic avoids skipped or repeated
// local hours. Reading progress and academic marks remain the only ledgers.
function schoolCalendar(pref,syllabus,progress){
 const order={
  scripture:[1,3,2,5,4,6,11,8,7,9,10],
  ministry:[10,9,1,5,3,2,4,7,8,6,11],
  history:[2,11,6,1,3,8,7,5,4,10,9]
 }[pref.path],result=[],unit=86400000;
 const anniversary=n=>{
  const d=new Date(pref.start);
  d.setUTCFullYear(d.getUTCFullYear()+n);
  return d.getTime();
 };
 for(let i=0;i<pref.years;i++){
  const ids=order.slice(Math.round(i*11/pref.years),Math.round((i+1)*11/pref.years));
  const days=[],end=anniversary(i+1);
  for(let t=anniversary(i);t<end;t+=unit){
   const d=new Date(t);
   if(pref.days==='any'||(d.getUTCDay()!==0&&d.getUTCDay()!==6))days.push(d.toISOString().slice(0,10));
  }
  // One unit for a lesson, two for an exam, four for the final paper.
  let weight=0;
  for(const id of ids){
   const [,slug,subject,lessons]=syllabus.find(row=>row[0]===id),marks=progress(id);
   if(!marks)throw Error('Academic record unavailable');
   for(let slot=1;slot<=18;slot++){
    const part=slot===17?'exam':slot===18?'paper':slot;
    const title=slot===17?'Examination':slot===18?'Research paper':lessons[slot-1];
    const done=marks.has(slot)>=(slot===17?6:1);
    result.push({id,slug,subject,title,slot,year:i+1,date:days[Math.floor(days.length*weight/(22*ids.length))],done,href:'/topics/'+slug+'/'+part});
    weight+=slot===18?4:slot===17?2:1;
   }
  }
 }
 return result;
}
function schoolAgenda(tasks,today){
 const due=tasks.filter(t=>!t.done&&t.date<=today),next=tasks.find(t=>!t.done);
 return {due,next,scheduled:tasks.find(t=>t.date===today),upcoming:tasks.filter(t=>!t.done&&t.date>today).slice(0,5)};
}
// Living School interface
(function(){
 'use strict';
 const get=id=>document.getElementById(id),panel=get('school');
 if(!panel||!panel.dataset.academicList)return;
 const key='veymont-curriculum',syllabus=JSON.parse(panel.dataset.academicList);
 const form=get('school-form'),editor=get('school-edit'),state=get('school-state');
 const calendar=get('school-years-list'),agenda=get('school-today'),print=get('school-print'),stop=get('school-stop');
 const path=get('school-path'),years=get('school-years'),start=get('school-start'),days=get('school-days');
 const date=s=>new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
 const newDay=()=>window.dailyBible.dateKey(new Date());
 const el=(name,text,cls)=>{
  const x=document.createElement(name);
  if(text)x.textContent=text;
  if(cls)x.className=cls;
  return x;
 };
 const link=(label,href,cls)=>{const a=el('a',label,cls);a.href=href;return a};
 const label=t=>t.subject+' · '+(t.slot<=16?'Lesson '+t.slot+' · ':'')+t.title;
 const valid=p=>p&&Object.keys(p).length===4&&['scripture','ministry','history'].includes(p.path)&&
  [1,2,3,4].includes(p.years)&&['any','weekdays'].includes(p.days)&&typeof p.start==='string'&&
  /^\d{4}-\d\d-\d\d$/.test(p.start)&&p.start>='1900-01-01'&&p.start<='9995-12-31'&&Number.isFinite(Date.parse(p.start))&&new Date(p.start).toISOString().slice(0,10)===p.start;
 let last='',saved,dirty=false;
 function refresh(){
  const today=last=newDay(),open=new Set(Array.from(calendar.querySelectorAll('details[open]'),x=>x.dataset.row));
  agenda.textContent='';calendar.textContent='';state.textContent='';
  agenda.hidden=print.hidden=stop.hidden=editor.hidden=get('school-lead').hidden=true;
  try{
   const raw=localStorage.getItem(key),p=raw===null?null:JSON.parse(raw);
   if(raw!==null&&!valid(p))throw Error('Invalid schedule');
   if(!dirty||saved!==raw){
    start.value=p?.start||today;path.value=p?.path||'scripture';years.value=String(p?.years||2);days.value=p?.days||'any';
   }
   if(saved!==raw)editor.open=!p;
   saved=raw;editor.hidden=false;
   get('school-lead').hidden=!!p;
   if(!p)return;
   stop.hidden=false;
   const reading=window.dailyBible.read();
   if(!reading)throw Error('Reading record unavailable');
   const o=window.dailyBible.overview(reading,today),tasks=schoolCalendar(p,syllabus,window.academicProgress);
   const {due,next,scheduled,upcoming}=schoolAgenda(tasks,today);
   const count=tasks.filter(t=>t.done).length,subjects=tasks.filter(t=>t.slot===18&&tasks.every(x=>x.id!==t.id||x.done)).length;
   const summary=el('p',path.options[path.selectedIndex].text+' · '+p.years+' '+(p.years===1?'year':'years')+' from '+date(p.start),'small');
   const finished=o.complete||!!o.last;
   const heading=el('h3',!next&&o.complete?'Curriculum complete':finished&&!due.length?'Today’s study is complete':'Today · '+date(today));
   const status=el('p',subjects+' of 11 subjects complete · '+count+' of 198 assignments · '+Object.keys(reading.done).length.toLocaleString('en-US')+' of 1,189 chapters','small');
   const meter=el('progress');meter.max=198;meter.value=count;meter.setAttribute('aria-label','Academic assignments complete');
   const list=el('ol',null,'school-agenda');
   const bible=el('li');
   bible.append(link(o.complete?'Whole Bible complete':finished?'Reading complete · review day '+o.last.day:get('daily-go').textContent,finished?'#daily-card':'/guided/plan/'+o.active.next));
   list.append(bible);
   if(scheduled){
    const row=el('li');row.append(link((scheduled.done?'Complete · ':'')+label(scheduled),scheduled.href));list.append(row);
   }else list.append(el('li',next?'No new course assignment today.':'All academic assignments complete.'));
   agenda.append(heading,list);
   const missed=due.filter(t=>t.date<today);
   if(missed.length){
    const p=el('p','Earlier work remaining · '+missed.length+'. ');
    p.append(link('Resume '+label(missed[0]),missed[0].href));agenda.append(p);
   }
   if(upcoming.length){
    const box=el('details'),ul=el('ul');
    box.append(el('summary','Up next · '+date(upcoming[0].date)+' · '+upcoming[0].subject));
    for(const t of upcoming){const li=el('li',date(t.date)+' · ');li.append(link(label(t),t.href));ul.append(li)}
    box.append(ul);agenda.append(box);
   }
   agenda.append(summary,meter,status);
   for(let y=1;y<=p.years;y++){
    const rows=tasks.filter(t=>t.year===y),year=el('details'),done=rows.filter(t=>t.done).length;
    year.dataset.row='year'+y;year.open=open.has(year.dataset.row);
    year.append(el('summary','Year '+y+' · '+date(rows[0].date)+' · '+done+' of '+rows.length+' complete'+(next?.year===y?' · Next assignment':'')));
    for(const id of new Set(rows.map(t=>t.id))){
     const term=rows.filter(t=>t.id===id),box=el('details'),ul=el('ol');
     box.dataset.row='course'+id;box.open=open.has(box.dataset.row);
     const completed=term.filter(t=>t.done).length;
     box.append(el('summary',term[0].subject+' · '+(completed===18?'Complete':completed+' of 18')));
     for(const t of term){
      const li=el('li');
      li.append(link(t.title,t.href),el('small',date(t.date)+(t.done?' · Complete':t.date===today?' · Today':t.date<today?' · Catch up':'')));
      ul.append(li);
     }
     box.append(ul);year.append(box);
    }
    calendar.append(year);
   }
   calendar.append(el('p','The dates show when to start each assignment. Extra time follows exams and papers. To finish a subject, complete its 16 responses, earn at least 6 of 8 on the exam and review the paper. You can open any assignment today.','small'));
   agenda.hidden=print.hidden=false;
  }catch{state.textContent='Unable to read your schedule or study record. Check browser storage. Your saved work is unchanged.'}
 }
 form.addEventListener('input',()=>{dirty=true});
 form.onsubmit=e=>{
  e.preventDefault();
  const p={path:path.value,years:+years.value,days:days.value,start:start.value};
  if(!valid(p)){state.textContent='Choose a valid start date and study path.';return}
  try{localStorage.setItem(key,JSON.stringify(p))}
  catch{state.textContent='Could not save your schedule. Check available browser storage.';return}
  dirty=false;editor.open=false;refresh();
  if(!agenda.hidden){state.textContent='Plan saved on this device.';panel.scrollIntoView({block:'start'})}
 };
 stop.onclick=()=>{
  try{localStorage.removeItem(key)}catch{state.textContent='Could not remove the schedule.';return}
  dirty=false;refresh();state.textContent='Schedule removed. All reading and subject progress is intact.';
 };
 print.onclick=()=>{
  const closed=Array.from(calendar.querySelectorAll('details:not([open])'));
  for(const d of closed)d.open=true;
  document.body.classList.add('school-print');
  const restore=()=>{for(const d of closed)d.open=false;document.body.classList.remove('school-print')};
  window.addEventListener('afterprint',restore,{once:true});
  try{window.print()}catch{restore();state.textContent='Use Print in your browser menu.'}
 };
 refresh();
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',e=>{if(!e.key||[key,'veymont-academics','veymont-daily'].includes(e.key))refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 get('daily-pace').addEventListener('change',refresh);
 window.setInterval(()=>{if(!document.hidden&&last!==newDay())refresh()},60000);
})();
