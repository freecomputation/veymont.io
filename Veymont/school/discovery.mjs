// Metadata comes only from published lessons. Never use a cookie, a submitted
// response, a query, a request host or the personalised part of a page.
import {lectures,guides,guided,courses,closeReadings,films,themes,seminary,languageCourses,tutorials} from '../.local/data.mjs';
const base='https://veymont.io';
const brand='Veymont';
const lessons=courses.flatMap(course=>course.lessons);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>s.trim().replace(/\s+/g,' ');
function excerpt(value){
 const line=clean(value);
 if(line.length<=166)return line;
 const end=line.slice(0,164).search(/[.?!](?= [^.!?]*$)/);
 return end>82?line.slice(0,end+1):line.slice(0,161).replace(/\s+\S*$/,'').replace(/[,:;–]$/,'')+'…';
}
const indexes={
 '/site-map':['Site map | Explore Veymont','Find a course, sermon, Bible film, book or study tool. Browse every main department of the school, including guest teachers and student services.'],
 '/daily':['Verse of the Day | King James Bible','Read a carefully selected KJV passage with its context, a reflection, a cross-reference and a question for study.'],
 '/watch/teachers':['Preachers and teachers | Guest Bible teaching','Explore guest sermons and Bible teaching by Peter S. Ruckman, Gene Kim, Bryan Denlinger and other teachers. Study each message alongside the King James Bible.'],
 '/declaration':['Declaration of Faith','Read a personal declaration of faith in the Lord Jesus Christ, with King James Bible references for each affirmation.'],
 '/gospel':['What must I do to be saved? | KJV Gospel study','Follow the Philippian jailer’s question through six readings in the King James Bible on Christ, grace, faith and assurance.'],
 '/curriculum':['Independent KJV Bible curriculum','Study twelve terms, six advanced seminars and independent research. Earn three nondegree diplomas with open-book examinations.'],
 '/offline':['Offline shelf','Open saved Veymont studies on this device.'],
 '/old-testament':['School of Old Testament Studies | Free KJV courses','Explore the Law, history, poetry, wisdom and prophets in 39 books, 929 chapter studies and 2,787 close readings.'],
 '/new-testament':['School of New Testament Studies | Free KJV courses','Study all 27 books and 7,957 verses through six divisions, including Pauline studies, fourteen doctrine seminars and a five-year plan.'],
 '/preserve':['Download the free KJV Bible school for offline study','Save Veymont’s Bible courses and study tools. Follow the recovery guide to collect the KJV and books separately and restore the school without an account or key.'],
 '/':['Free KJV Bible Study and Courses','Study the King James Bible at Veymont, a free online school with courses for all 66 books, daily readings, chapter commentary and a theological library.'],
 '/courses':['Free Bible courses from Genesis to Revelation','Choose any book of the Bible. Work through 1,189 chapter studies, compare related passages and write a final paper at your own pace.'],
 '/bible':['King James Bible online | Red-letter KJV','Read all 66 books of the King James Bible. Select a word, phrase or verse for study notes, cross-references, language tools and a private margin.'],
 '/close-reading':['KJV Bible commentary and close readings','Study a chapter in three parts with a second passage beside each reading. Bring the evidence together in a written exercise for teaching or personal study.'],
 '/bibliography':['Search the Christian library | Books and sermons','Find historical books, homilies and sermons by author or subject. Follow annotated Bible reading guides and prepare a bibliography for preaching or study.'],
 '/library':['Theological library and Bible reference works','Browse historical Christian books, dictionaries, commentaries and reference tools. Follow a passage from Scripture to the authors who discussed it.'],
 '/desk-tools':['Bible Study Desk | KJV study tools','Compare KJV passages, search a concordance, practise verses and look up Bible words. Save your reading notes and research in this browser.'],
 '/institute':['Historical Research Institute | Bible and church history','Explore the history of the King James Bible, manuscripts and the early church through 82 studies, primary sources and eight interactive maps.'],
 '/languages':['Biblical Hebrew, Greek and Aramaic courses','Learn Biblical Hebrew, New Testament Greek and Biblical Aramaic in 36 free lessons with KJV readings, passage exercises and course reviews.'],
 '/seminary':['Pastoral Seminary | Free KJV ministry courses','Study preaching, doctrine, pastoral care and church life through six free courses with KJV readings, case studies, exams and written ministry practice.'],
 '/topics':['Topical Bible studies','Explore Scripture, theology and ministry in short studies and full courses. Read paired KJV passages and test an interpretation against a worked example or objection.'],
 '/seminars':['Free Bible and theology seminars','Choose from twelve seminars in biblical reading, doctrine and interpretation. Each includes three lessons with Scripture, discussion and a self-check.'],
 '/questions':['Questions of faith and Christian doctrine','Enter the debate hall to compare interpretations of Scripture. Read objections, replies and historical sources on faith, election, perseverance and more.'],
 '/watch':['Veymont films and illustrated lessons','Study the KJV with six silent films, ten short readings and the interactive lecture hall.'],
 '/music':['Instrumental music for Bible study','Choose a quiet instrumental piece to accompany your study at Veymont. Playback starts only when you choose to listen.'],
 '/about':['About the School of Scripture','Veymont is a free school of Scripture that teaches from the King James Bible. Learn how the courses work and how the school selects its sources, artwork and red-letter readings.'],
 '/help':['Help with Bible study and the notebook','Learn how to follow a Bible course, compare Scripture, prepare a sermon, print a study collection and keep a backup of your notebook.'],
 '/guided':['Guided Study | Daily KJV Bible lessons','Follow a whole-Bible reading plan or try a short multiple-choice study. Get hints and explanations, with no required writing.'],
 '/guided/plan':['Read the whole KJV Bible in one year or at your own pace','Read Genesis through Revelation in 365 or 730 studies, or take one chapter a day. Each chapter includes a question, a hint and a study note.'],
 '/writing':['Pastoral writing desk','Write a sermon, lesson, devotion or pastoral letter with KJV passages and saved readings.'],
 '/my-study':['My Study','Return to your reading, lessons and writing in this browser.'],
 '/my-stats':['Study record','Review your progress and active study time in this browser.'],
 '/notebook':['My Notebook','Your personal study record in this browser.'],
 '/sermons':['Sermon preparation','Prepare a sermon manuscript and handout in your browser.']
};
const art={
 reading:['anna.jpg','Old Woman Reading by Rembrandt van Rijn',1225,1536],
 city:['jerusalem.jpg','Jerusalem from the Mount of Olives by Frederic Edwin Church',1000,643],
 scripture:['folio.jpg','Still Life with Bible by Vincent van Gogh',740,626],
 books:['books.jpg','Books and Pamphlets by Jan Davidsz. de Heem',740,576]
};
export const privateStudy=path=>/^\/curriculum\/(?:check\/|awards$)/.test(path)||/^\/curriculum\/(?:[1-4]\/exam|final|record)$/.test(path)||path==='/offline'||path==='/music/study'||/^\/new-testament\/[a-z0-9-]+\/paper$/.test(path)||path==='/institute/desk'||/^\/seminary\/[a-z-]+\/(?:practice|paper)$/.test(path)||path==='/writing'||path.startsWith('/bibliography/read/')||path.startsWith('/guided/plan/')||['/notebook','/sermons','/my-study','/my-study/portal','/my-stats'].includes(path)||/^\/(?:courses|topics)\/[^/]+\/paper$|^\/close-reading\/[^/]+\/\d+\/4$/.test(path);
export function metadata(path,publicTitle='',summary='',hide=false){
 const [,section,id,n,k]=path.split('/'),book=guides.find(x=>x.id===id);
 let [title,description]=indexes[path]||[publicTitle,summary];
 const crumbs=[['Veymont','/']];
 const add=(name,url)=>crumbs.push([name,url]);
 const root='/'+section;
 if(path==='/bibliography')add('Library','/library');
 if(id&&indexes[root])add(indexes[root][0].split(' | ')[0],root);
 let entity,collection=['/institute','/languages','/seminary','/bible','/bibliography','/courses','/library','/topics','/close-reading','/watch','/questions','/seminars'].includes(path);
 if(book&&['bible','courses','close-reading'].includes(section)){
  const name=id==='psalms'&&n?'Psalm':book.name;
  const ref=name+(n?' '+n:'');
  const volume=closeReadings[id],row=volume?.rows[+n-1],study=book.studies[+n-1];
  if(n)add(book.name,root+'/'+id);
  if(section==='bible'){
   title=ref+' | King James Version (KJV)';
   description=n?'Read '+ref+' in the King James Bible. '+study.question+' Explore the cross-references and chapter study.':'Read '+book.name+' in the King James Bible. '+book.intro;
   collection=!n;
  }else if(section==='courses'){
   title=n==='paper'?name+' final paper':ref+(n?' Bible study':' | Free Bible course');
   description=n==='paper'?book.project:n?ref+' study guide. '+study.question+' '+study.note:'A course in '+name+'. '+book.intro;
   if(!n)entity='Course';
   else if(study)entity='LearningResource';
  }else{
   title=ref+(k?' · '+(k==='4'?'Chapter exercise':publicTitle.replace(ref+' · ','')):n?' commentary · '+row.title:' commentary · '+volume.heading);
   description=k?ref+' · '+(k==='4'?'A written exercise.':'Reading '+k+'.')+' '+(summary||row.intro):n?ref+' in three readings. '+row.intro:book.name+' in detail. '+volume.intro;
   if(k)add(ref,root+'/'+id+'/'+n);
   if(k)entity='LearningResource';else collection=true;
  }
 }else if(section==='guided'){
  if(id==='plan'){entity='Course';collection=true}
  else if(id){
   title=publicTitle+' · Guided Study';description=summary;entity='LearningResource';
  }else{
   entity='Course';collection=true;
   description+=' Choose any of the '+guided.flatMap(u=>u.lessons).length+' lessons.';
  }
 }else if(section==='lesson'){
  const lesson=lessons[+id-1];add('Seminars','/seminars');
  title=lesson.title+' · '+lesson.ref;
  description=lesson.ref+'. '+lesson.text[0];entity='LearningResource';
 }else if(section==='institute'&&id){
  if(n){add(({timeline:'Church history',kjv:'KJV history',atlas:'Biblical atlas',manuscripts:'Manuscripts',documents:'Primary documents'})[id],root+'/'+id);entity='LearningResource'}
  else collection=id!=='desk';
 }else if(section==='languages'&&id){
  const course=languageCourses.find(c=>c.slug===id);
  if(n)add(course.name,root+'/'+id);
  title=n?publicTitle:course.name+' | School of Biblical Languages';
  description=n==='exam'?'Review '+course.name+' with eight questions, explanations and links to the lessons.':n?course.name+' · Lesson '+n+'. '+course.lessons[+n-1].aim:course.description;
  entity=n?'LearningResource':'Course';
 }else if(section==='seminary'&&id){
  const course=seminary.find(c=>c.slug===id);
  if(n)add(course.title,root+'/'+id);
  title=n?publicTitle+' · '+course.title:course.title+' | Pastoral Seminary';
  description=n==='exam'?'Test your judgment in '+course.title+' with eight questions, explanations and links back to the course.':n==='practice'||n==='paper'?course[n].task:n?course.lessons[+n-1].case:course.goal;
  entity=n?'LearningResource':'Course';
 }else if(section==='topics'&&id){
  const course=themes.find(t=>t.slug===id);
  if(n)add(course.subject||course.title,root+'/'+id);
  title=n?publicTitle+' · '+(course.subject||course.title):course.term?course.subject+' | 16-lesson course':course.title+' | Topical Bible study';
  description=n==='exam'?'Review '+course.subject+' with eight questions across four units. Check the evidence behind each answer, revisit the readings and try again.':
   n==='paper'?course.term.paper.task:n?(course.subject||course.title)+' · Lesson '+n+'. '+course.lessons[n-1].text:course.term?.goal||course.lead;
  entity=n?'LearningResource':'Course';
 }else if(section==='questions'&&id){
  if(id==='sources'){
   description='Trace fourteen historical positions to their original sections. Check the limits of each comparison and learn how to report a misquotation or an unfair account.';
   entity='CollectionPage';
  }else{
   const topic=tutorials.find(t=>t.slug===id);
   if(n==='guide')add(topic.title,root+'/'+id);
   description=n==='guide'?'A printable discussion guide for two readers or a group. '+topic.debate.test:topic.debate.hinge;
   entity='LearningResource';
  }
 }else if(section==='watch'&&id){
  const film=films.find(f=>f.slug===id);
  description=film?film.ref+'. '+film.desc:summary||'Watch '+title+' in the Veymont lecture hall.';
  if(['waters','voyage'].includes(id)||lectures.series.some(l=>l.slug===id))entity='LearningResource';
  if(id==='hall'||id==='pulpit')collection=true;
  if(id.startsWith('sermon-'))entity='Article';
 }
 if(section==='curriculum'){
  if(n&&/^[1-4]$/.test(id))add('Year '+id,root+'/'+id);
  if(id)entity='Course';else collection=true;
 }
 if(section==='old-testament'){
  collection=!id;
  if(n&&book)add(book.name,root+'/'+id);
  if(book)entity=n?'LearningResource':'Course';
 }
 if(section==='new-testament'){
  collection=!id||['plan','pauline'].includes(id)||id==='doctrine'&&!n;
  if(n&&book)add(book.name,root+'/'+id);
  if(k&&book)add(book.name+' '+n,root+'/'+id+'/'+n);
  if(!collection)entity=book&&!n?'Course':'LearningResource';
 }
 title=clean(title);description=excerpt(description);
 const pageTitle=title+' | '+brand;
 const basic='<title>'+escape(pageTitle)+'</title><meta name="description" content="'+escape(description)+'">';
 if(hide||privateStudy(path))return basic+'<meta name="robots" content="noindex, noarchive">';
 const url=base+path,siteId=base+'/#site',orgId=base+'/#school';
 const [image,alt,width,height]=art[path==='/guided'?'reading':section==='bible'?'scripture':['library','bibliography','courses','seminars','lesson','desk-tools','questions','topics'].includes(section)?'books':'city'];
 const img=base+'/'+image;
 const page={'@type':collection?'CollectionPage':'WebPage','@id':url+'#page',url,name:pageTitle,description,inLanguage:'en',isAccessibleForFree:true,isPartOf:{'@id':siteId}};
 const graph=[{'@type':'EducationalOrganization','@id':orgId,name:'Veymont School of Scripture',url:base+'/'},
  {'@type':'WebSite','@id':siteId,name:brand,alternateName:'Veymont School of Scripture',url:base+'/',publisher:{'@id':orgId}},page];
 if(path==='/'){
  graph[0].description=description;
  graph[0].logo=base+'/mark.svg';
  page.about={'@id':orgId};
 }
 if(path==='/preserve')page.mainEntity={
  '@type':'SoftwareSourceCode',name:'Veymont independent school',description,
  codeRepository:'https://github.com/freecomputation/veymont.io/tree/main/Veymont',
  license:base+'/preserve/LICENSE.txt',isAccessibleForFree:true,creator:{'@id':orgId}
 };
 if(entity)page.mainEntity={'@type':entity,name:title,url,description,isAccessibleForFree:true,inLanguage:'en',provider:{'@id':orgId}};
 if(path!=='/'){
  add(title,path);
  page.breadcrumb={'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,u],i)=>({'@type':'ListItem',position:i+1,name,item:base+u}))};
 }
 const json=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
 const og={'og:site_name':brand,'og:type':'website','og:title':pageTitle,'og:description':description,'og:url':url,'og:image':img,'og:image:width':width,'og:image:height':height,'og:image:alt':alt};
 const social={'twitter:card':'summary_large_image','twitter:title':pageTitle,'twitter:description':description,'twitter:image':img,'twitter:image:alt':alt};
 const tags=(entries,key)=>Object.entries(entries).map(([name,value])=>'<meta '+key+'="'+name+'" content="'+escape(value)+'">').join('');
 return basic+'<link rel="canonical" href="'+escape(url)+'"><meta name="robots" content="index, follow, max-image-preview:large">'+tags(og,'property')+tags(social,'name')+'<script type="application/ld+json">'+json+'</script>';
}
