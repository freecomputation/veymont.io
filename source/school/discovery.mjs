// Metadata comes only from published lessons. Never use a cookie, a submitted
// response, a query, a request host or the personalised part of a page.
import {guides,guided,courses,closeReadings,films,themes,tutorials} from './data.mjs';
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
 '/':['Free KJV Bible Study | School of Scripture','Study the King James Bible with free courses for all 66 books. Read chapter commentary, compare passages and turn your notes into sermons and teaching outlines.'],
 '/courses':['Free Bible courses from Genesis to Revelation','Choose any book of the Bible. Work through 1,189 chapter studies, compare related passages and write a final paper at your own pace.'],
 '/bible':['King James Bible online | Red-letter KJV','Read all 66 books of the King James Bible. Select a word, phrase or verse for study notes, cross-references, language tools and a private margin.'],
 '/close-reading':['KJV Bible commentary and close readings','Study a chapter in three parts with a second passage beside each reading. Bring the evidence together in a written exercise for teaching or personal study.'],
 '/library':['Theological library and Bible reference works','Browse historical Christian books, dictionaries, commentaries and reference tools. Follow a passage from Scripture to the authors who discussed it.'],
 '/desk-tools':['Bible Study Desk | KJV study tools','Compare KJV passages, search a concordance, practise verses and look up Bible words. Save your reading notes and research in this browser.'],
 '/topics':['Topical Bible studies','Explore biblical themes in four lessons each. Read paired passages, consider the commentary and develop a conclusion supported by Scripture.'],
 '/seminars':['Free Bible and theology seminars','Choose from twelve seminars in biblical reading, doctrine and interpretation. Each includes three lessons with Scripture, discussion and a self-check.'],
 '/questions':['Questions of faith and Christian doctrine','Consider competing readings of Scripture. Examine the strongest objection to a position and put your conclusion into your own words.'],
 '/watch':['Bible lessons, sermons and services','Watch short Scripture studies with transcripts, follow a recorded sermon in your Bible or join a church service as it is broadcast.'],
 '/music':['Instrumental music for Bible study','Choose a quiet instrumental piece to accompany your study at Veymont. Playback starts only when you choose to listen.'],
 '/about':['About the School of Scripture','Learn how Veymont teaches the King James Bible, why every course is free and how the school selects its art and red-letter readings.'],
 '/help':['Help with Bible study and the notebook','Learn how to follow a Bible course, compare Scripture, prepare a sermon, print a study collection and keep a backup of your notebook.'],
 '/guided':['Guided Study | Daily KJV Bible lessons','Follow a whole-Bible reading plan or try a short multiple-choice study. Get hints and explanations, with no required writing.'],
 '/guided/plan':['Read the whole KJV Bible in one year or at your own pace','Read Genesis through Revelation in 365 or 730 studies, or take one chapter a day. Each chapter includes a question, a hint and a study note.'],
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
export const privateStudy=path=>path.startsWith('/guided/plan/')||['/notebook','/sermons','/my-study','/my-stats'].includes(path)||/^\/courses\/[^/]+\/paper$|^\/close-reading\/[^/]+\/\d+\/4$/.test(path);
export function metadata(path,publicTitle='',summary='',hide=false){
 const [,section,id,n,k]=path.split('/'),book=guides.find(x=>x.id===id);
 let [title,description]=indexes[path]||[publicTitle,summary];
 const crumbs=[['Veymont','/']];
 const add=(name,url)=>crumbs.push([name,url]);
 const root='/'+section;
 if(id&&indexes[root])add(indexes[root][0].split(' | ')[0],root);
 let entity,collection=['/bible','/courses','/library','/topics','/close-reading','/watch','/questions','/seminars'].includes(path);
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
 }else if(section==='topics'&&id){
  const course=themes.find(t=>t.slug===id);
  if(n)add(course.title,root+'/'+id);
  title=n?publicTitle+' · '+course.title:course.title+' | Topical Bible study';
  description=n?course.title+' · Lesson '+n+'. '+course.lessons[n-1].text:course.lead;
  entity=n?'LearningResource':'Course';
 }else if(section==='questions'&&id){
  description=tutorials.find(t=>t.slug===id).lead;entity='LearningResource';
 }else if(section==='watch'&&id){
  const film=films.find(f=>f.slug===id);
  description=film?film.ref+'. '+film.desc:summary||'Watch '+title+' in the Veymont lecture hall.';
 }
 title=clean(title);description=excerpt(description);
 const pageTitle=title+' | '+brand;
 const basic='<title>'+escape(pageTitle)+'</title><meta name="description" content="'+escape(description)+'">';
 if(hide||privateStudy(path))return basic+'<meta name="robots" content="noindex, noarchive">';
 const url=base+path,siteId=base+'/#site',orgId=base+'/#school';
 const [image,alt,width,height]=art[path==='/guided'?'reading':section==='bible'?'scripture':['library','courses','seminars','lesson','desk-tools','questions','topics'].includes(section)?'books':'city'];
 const img=base+'/'+image;
 const page={'@type':collection?'CollectionPage':'WebPage','@id':url+'#page',url,name:pageTitle,description,inLanguage:'en',isAccessibleForFree:true,isPartOf:{'@id':siteId}};
 const graph=[{'@type':'EducationalOrganization','@id':orgId,name:'Veymont School of Scripture',url:base+'/'},
  {'@type':'WebSite','@id':siteId,name:brand,alternateName:'Veymont School of Scripture',url:base+'/',publisher:{'@id':orgId}},page];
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
