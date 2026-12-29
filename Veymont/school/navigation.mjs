// All labels and paths in this collection are editorial constants, never user input.
const portable=true;
const groups=[
 ['Scripture','Bible and daily reading',[
  ['/bible','Holy Bible','King James Bible · Read or listen'],['/daily','Verse of the Day','Read in context'],['/guided','Guided Study','Lessons and reading schedules'],['/guided/plan','Whole Bible plan','365, 730 or 1,189 readings'],['/close-reading','Close readings','Three studies per chapter'],['/gospel','The Gospel','What must I do to be saved?']]],
 ['Academy','Courses and qualifications',[
  ['/courses','All book courses','Genesis to Revelation'],['/curriculum','Independent diplomas','Three levels of study'],['/old-testament','Old Testament','Law, prophets and writings'],['/new-testament','New Testament','Gospels, letters and prophecy'],['/topics','Topical courses','Doctrine, history and ministry'],['/seminary','Pastoral Seminary','Preaching and care'],['/languages','Biblical languages','Greek, Hebrew and Aramaic'],['/seminars','Seminars','Reading, doctrine and interpretation'],['/questions','Questions of faith','Compare interpretations']]],
 ['Lecture Hall','Films, teaching and worship',[
  ['/watch','Lecture Hall','All seven departments'],['/watch/passages','Watch by passage','Find a verse, topic or teacher'],['/watch/teachers','Preachers and teachers','Browse guest collections'],['/watch#film-collections','Sacred Cinema','Films and Gospel passages'],['/watch/pulpit','The Pulpit','Sermon library'],['/watch/hall','Illustrated studies','Lectures and transcripts'],['/watch#comparison','Comparative Theology','Hear two readings of election'],['/watch#church-history','Church History','People and documents'],['/watch#scholarship','Biblical Scholarship','Text and interpretation'],['/watch#live','Living Churches','Live services'],['/music','Study music','Piano and quiet reading']]],
 ['Library','Books and research',[
  ['/library','Library','Browse the shelves'],['/bibliography','Find a reading','Authors, books and sermons'],['/institute','Historical Research Institute','Sources and maps'],['/reading-room','Scholars’ Reading Room','Student papers'],['/research','Research collections','Historical sources'],['/concordance','Concordance','Find a word in Scripture'],['/cross-references','Cross-references','Compare passages'],['/atlas','Bible atlas','Places and journeys'],['/museum','Museum','Manuscripts and editions'],['/study?archive=1','Course archive','Earlier course materials']]],
 ['Your study','Writing and fellowship',[
  ['/my-study','My Study','Return to your reading'],['/notebook','My Notebook','Notes, export and restore'],['/sermons','Sermon preparation','Manuscript and handout'],['/writing','Writing desk','Pastoral writing'],['/desk-tools','Study Desk','Compare Scripture and practise verses'],['/my-stats','Study record','Progress and transcript'],['/curriculum/awards','My diplomas','Download and print'],['/offline','Offline shelf','Read saved studies'],['/fellowship','Fellowship Hall','Conversation with other students'],['/my-account','Student accounts','Sign in and sync devices']]],
 ['Veymont','School and beliefs',[
  ['/about','About the school','How to study and art credits'],['/declaration-of-liberty','Academic and spiritual liberty','Our commitment to inquiry'],['/declaration','Declaration of Faith','Voluntary profession of faith'],['/help','Help','A reader’s guide'],['/standards','Sources and standards','Review and publication'],['/errata','Corrections','Report a concern'],['/preserve','Preserve Veymont','Download the independent edition'],['/privacy','Privacy','Reading records and device settings'],['/observatory','Observatory','Public activity and preferences']]]
];
const hosted=new Set(['/watch/passages','/my-account','/observatory','/fellowship','/reading-room','/study?archive=1','/watch#comparison','/watch#live','/watch#scholarship','/watch#church-history','/watch#film-collections','/research','/atlas','/cross-references','/museum']);
const available=([url])=>!portable||!hosted.has(url);
function href(url){
 return portable&&url==='/watch/teachers'?'https://veymont.io'+url:url;
}
export const quickLinks=groups.map(([name,,rows])=>[name,rows.filter(available).filter(([url],i)=>i<4||url==='/fellowship'||url==='/desk-tools'||url==='/gospel'||url==='/about'||url==='/my-account').map(([url,title])=>[href(url),title])]);
export const explore=`<div class="vm-browse"><a href="/site-map" class="vm-older">Site map</a><button type="button" class="vm-menu" popovertarget="vm-explore"><span aria-hidden="true"></span>Explore</button>
 <div id="vm-explore" popover="auto" role="region" aria-label="Explore the school">
 <div class="vm-menu-title"><strong>Explore Veymont</strong><a href="/site-map">Full site map</a><button type="button" popovertarget="vm-explore" popovertargetaction="hide" aria-label="Close menu">×</button></div>
 <div class="vm-choices">${quickLinks.map(([label,rows])=>`<div><strong>${label}</strong>${rows.map(([url,title])=>`<a href="${url}">${title}</a>`).join('')}</div>`).join('')}</div>
 </div></div>`;
export function siteMap(){
 return {section:'Site map',title:'Site map',cls:'medium vm-map',body:`<p class="eyebrow">School of Scripture</p><h1>Site map</h1>
 <div class="vm-map-search" hidden><label for="map-query">Find a page</label><input type="search" autocomplete="off" id="map-query" placeholder="Try films, transcript or Greek"><span id="map-count" role="status"></span></div>
 <div class="vm-index">${groups.map(([name,description,rows])=>`<section><h2>${name}</h2><p>${description}</p>${rows.filter(available).map(([url,title,detail])=>`<a href="${href(url)}">${title}<small>${detail}</small></a>`).join('')}</section>`).join('')}</div>`};
}

