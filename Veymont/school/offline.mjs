// Only public, original study material and references. Do not serialize the
// course objects themselves: they also carry passages, answer keys and media.
import {termPack} from './curriculum.mjs';
import {books,guides,guided,courses,themes,seminary,languageCourses} from '../.local/data.mjs';

const chapter=(book,n)=>(book.id==='psalms'?'Psalm':book.name)+' '+n;
function reference(key){
 const [id,n,range]=key.split('/');
 return chapter(books.find(book=>book.id===id),n)+(range?':'+range.replace('-','–'):'');
}
const section=(title,...lines)=>({title,lines:lines.filter(Boolean)});
function study(g,n){
 const lesson=g.studies[n-1],label=chapter(g,n);
 const [verse,ask]=lesson.check;
 const pairs=lesson.refs.map(([v,i,c,a,z])=>label+':'+v+' with '+chapter(books[i],c)+':'+a+(z>a?'–'+z:''));
 return section(label,lesson.question,...pairs,lesson.note,ask+' Look at verse '+verse+'.');
}
const daily=guides.flatMap(g=>g.studies.map((_,i)=>[g,i+1]));
const guidedLessons=guided.flatMap(unit=>unit.lessons);
const seminars=courses.flatMap(course=>course.lessons);

export async function offlinePack(name,asset){
 if(typeof name!=='string'||!name||name.length>120)return null;
 const pack=(title,sections,path='/'+name)=>({version:1,path,title,sections});
 const term=/^curriculum\/([1-4])\/([1-3])$/.exec(name);
 if(term){const {title,sections}=termPack(+term[1],+term[2]);return pack(title,sections)}
 const book=guides.find(g=>g.id===name||'courses/'+g.id===name);
 if(book){
  return pack(book.name+' · Book course',[
   section(book.theme,book.intro),
   ...book.studies.map((_,i)=>study(book,i+1)),
   section('Final paper',book.project)
  ],'/courses/'+book.id);
 }
 if(/^lesson\/[1-9]\d?$/.test(name)){
  const l=seminars[+name.split('/')[1]-1];
  return l?pack(l.title,[section(l.ref,...l.text),section('In your notebook',l.prompt,l.question)]):null;
 }
 if(/^guided\/plan\/[1-9]\d{0,3}$/.test(name)){
  const row=daily[+name.split('/')[2]-1];
  return row?pack(chapter(...row)+' · Daily reading',[study(...row)]):null;
 }
 if(/^guided\/[1-9]\d{0,3}$/.test(name)){
  const l=guidedLessons[+name.split('/')[1]-1];
  return l?pack(l.title,[section(reference(l.ref),l.intro),section('Think it through',...l.steps.map(s=>s.ask))]):null;
 }
 const unit=/^(topics|seminary|languages)\/([a-z0-9-]+)\/([1-9]\d?)$/.exec(name);
 if(unit){
  const topic=unit[1]==='topics';
  const courses=topic?themes:unit[1]==='languages'?languageCourses:seminary;
  const l=courses.find(t=>t.slug===unit[2])?.lessons[+unit[3]-1];
  if(!l)return null;
  if(unit[1]==='languages')return pack(l.title,[
   section(reference(l.ref),l.aim,...l.lesson,l.guide),section(reference(l.practice),l.task)
  ]);
  return pack(l.title,[section(l.refs.map(reference).join(' · '),...(
   topic?l.text.split(/\n+/):[l.case,l.method]
  )),section('In your notebook',topic?l.prompt:l.task)]);
 }
 const chapterPath=/^(courses|bible|close-reading|new-testament)\/([a-z0-9-]+)\/([1-9]\d{0,2})(?:\/([1-5]))?$/.exec(name);
 if(!chapterPath)return null;
 const [,kind,id,number,day]=chapterPath,n=+number,part=Number(day)||0;
 const g=guides.find(book=>book.id===id);
 if(!g||n>g.chapters)return null;
 const label=chapter(g,n);
 if(kind==='courses')return part?null:pack(label+' · Chapter study',[study(g,n)]);
 if(kind==='bible'&&part||kind==='close-reading'&&part>4||kind==='new-testament'&&(!part||g.number<=39))return null;

 // These passages of commentary also appear on the public, references-only
 // close-reading pages. Never fetch Scripture or the reader's selected edition.
 const row=await asset('/companions/'+g.id+'-'+n+'.json');
 const lesson=s=>section(s.title,[id+'/'+n+'/'+s.range,s.paired,s.further].filter(Boolean).map(reference).join(' · '),
  ...s.paragraphs,s.prompt);
 if(!part)return pack(label+' · Passage study',[
  section(row.title,row.intro),...row.sessions.map(lesson),section('Bring the readings together',row.synthesis)
 ]);
 if(part<=3){
  const s=row.sessions[part-1],sections=[lesson(s)];
  if(kind==='new-testament')sections.push(lesson(row.discussion.sessions[part-1]));
  return pack(label+' · '+s.title,sections);
 }
 if(kind==='close-reading')return pack(label+' · Chapter exercise',[
  ...row.sessions.map(s=>section(s.title,s.prompt)),section('Bring the readings together',row.synthesis)
 ]);
 if(part===4)return pack(label+' · Right division',[
  study(g,n),section('Read across the chapter',row.synthesis,row.discussion.synthesis)
 ]);
 return pack(label+' · Pastoral exercise',[
  section(label+':'+row.pastoral.verse,row.pastoral.question)
 ]);
}
