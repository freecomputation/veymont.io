import {guides,books,testament,viewingGuide} from '../.local/data.mjs';

const old=guides.slice(0,39);
const root='/old-testament';
const sections=[
 ['The Law',0,5,'Watch the promises narrow from all families to one household. Follow that household into Egypt and listen as the LORD addresses a nation at Sinai.'],
 ['History',5,17,'Keep track of the land, the throne and the house of God. Ask which of the three has been restored by the time Nehemiah closes the gates.'],
 ['Poetry and wisdom',17,22,'Identify who is speaking before taking a sentence as counsel. Compare a sufferer’s prayer with what his friends say about him.'],
 ['The major prophets',22,27,'Locate each speaker in relation to the fall of Jerusalem. What can a promise about the city mean to someone already in Babylon?'],
 ['The twelve minor prophets',27,39,'Name the nation each prophet addresses. Listen for the moment a warning against a neighbour becomes a charge against the hearer.']
];
// Each seminar has two main passages. Optional references after the prompt
// fill in events or quotations that span a chapter boundary.
// The comparison is a prompt for interpretation, independent of the reading mark.
const seminars=[
 ['genesis/15/1-6','romans/4/9-12','Before the sign','Place the counting of righteousness, the birth of Ishmael and circumcision in order. Which part of that sequence matters to Paul’s argument about the uncircumcised?','genesis/16/15-16','genesis/17/23-27'],
 ['exodus/12/15-28','1-corinthians/5/6-13','A feast and a household','What must each household put on the door, and what must it remove from the house? How does Paul connect the sacrifice of Christ with the Corinthians’ duty to judge conduct in their midst?'],
 ['leviticus/16/15-22','hebrews/9/6-14','Two movements on one day','Trace where the blood goes and where the living goat goes. Which movement does Hebrews describe when it speaks of entering in once?'],
 ['numbers/21/4-9','john/3/14-18','The serpent in the wilderness','What is lifted up, who has been bitten and what must the bitten person do? Test each part of the comparison against the words Christ actually uses.'],
 ['deuteronomy/8/1-6','matthew/4/1-4','The bread of the wilderness','How could hunger teach Israel something that a full storehouse could conceal? Read the answer Christ gave the tempter in light of Moses’ account of the forty years.'],
 ['joshua/21/43-45','hebrews/4/6-11','Rest and another day','What does the closing paragraph of Joshua 21 say was fulfilled? How does the later date of David’s invitation help the writer of Hebrews speak of a rest that remains?'],
 ['judges/6/11-16','judges/8/22-27','The man who declined a throne','Compare what Gideon says about himself at the winepress with what the men of Israel say after the victory. What did the ephod do to his household?'],
 ['ruth/2/10-12','ruth/3/7-11','Under whose wings?','Boaz asks the LORD to recompense Ruth. When Ruth later makes a request of Boaz, how does she invite him to take part in the answer to his own prayer?'],
 ['1-samuel/16/1-13','1-samuel/17/26-37','Two first impressions','Samuel looks at Eliab. Later, Eliab hears David speaking to the men. How reliable is each man’s judgment? Name the evidence David gives Saul.'],
 ['2-samuel/7/1-17','luke/1/26-33','A house for David','Distinguish the house David wants to build from the house the LORD promises to build. Which details of the latter promise appear in Gabriel’s announcement?'],
 ['1-kings/8/22-30','1-kings/8/46-53','The direction of prayer','Solomon says the heavens cannot contain God. Why, then, does he ask God to hear exiles who pray toward a particular land, city and house?'],
 ['2-kings/17/5-18','2-kings/23/21-27','Two kingdoms in judgment','Compare the account of Samaria’s fall with the verdict after Josiah’s passover. How does the historian preserve the king’s faithfulness alongside the sentence against Judah?'],
 ['1-chronicles/13/7-14','1-chronicles/15/11-15','A second journey for the ark','Compare the means of transport on the two journeys. What does David now understand about responsibility for the first breach?'],
 ['2-chronicles/36/14-23','ezra/1/1-6','Where one history becomes another','Read the decree twice. Which detail about the land closes Chronicles, and which details about neighbours and gifts open the new account?'],
 ['ezra/3/8-13','haggai/2/1-9','Remembering the first house','How did memory divide the people at the foundation? What question does Haggai ask the survivors, and on what grounds can they continue working?'],
 ['nehemiah/5/1-13','nehemiah/6/1-16','A wall and a debt','Compare the danger from creditors with the danger from surrounding enemies. Which repair required the leaders to return something they held?'],
 ['esther/4/10-17','esther/8/3-8','A second appeal','What personal danger does Esther face in chapter 4? Explain why the fall of Haman has still left her people in need of another petition.'],
 ['job/1/6-12','job/42/7-10','Who prays for whom?','What does the reader hear in the opening scene that the friends are never shown hearing? At the close of the book, who must offer a sacrifice, and whom does the LORD appoint to pray?'],
 ['psalms/22/1-8','psalms/22/22-31','From a cry to a congregation','Trace the change of audience in this psalm. How does the speaker’s experience of being heard support the call to praise among people who were absent?'],
 ['proverbs/26/4-5','proverbs/26/12','Two answers to a fool','Read the reason given after each instruction. In which case is the danger to the person answering, and in which case is it to the fool?'],
 ['ecclesiastes/3/9-15','ecclesiastes/12/9-14','The limits of searching','What can a man enjoy without understanding all that God does? Explain how the last two verses address the work whose consequences he cannot yet see.'],
 ['song-of-solomon/2/8-17','song-of-solomon/8/6-7','The voice at the window','Identify the speaker and the reported invitation in chapter 2. How do the images of waters and wealth in the closing poem measure the strength of love?'],
 ['isaiah/52/13-15','acts/8/30-35','Whom does the prophet mean?','Follow the servant across the chapter division into Isaiah 53. Which question does the reader in the chariot ask, and where does Philip begin his answer?','isaiah/53/1-12'],
 ['jeremiah/31/31-37','hebrews/8/6-13','The named houses','Who is named in Jeremiah’s promise, and with whom does Hebrews say fault was found? How does the writer use the word “new” to reason about the first covenant?'],
 ['lamentations/3/19-26','lamentations/3/40-48','Remembering in affliction','The speaker deliberately recalls something after describing what he cannot forget. When the voice changes from one man to many, what does he ask the people to do?'],
 ['ezekiel/37/1-14','ezekiel/37/15-23','Bones and two sticks','Let the explanation given to Ezekiel identify the bones. What additional division among the people does the sign of the two sticks address?'],
 ['daniel/2/31-45','daniel/7/13-18','A kingdom received','Compare the stone in Nebuchadnezzar’s dream with the kingdom in Daniel’s vision. Who establishes the kingdom and who receives it?'],
 ['hosea/11/1-9','matthew/2/13-15','The son called out of Egypt','Identify the son in Hosea’s account of the past. What part of his history does Matthew take up, and which conduct in Hosea belongs specifically to Israel?'],
 ['joel/2/28-32','acts/2/1-21','What the crowd heard','What did the visitors hear in their own tongues? Compare the question in verse 12 with the accusation in verse 13. How does Peter use Joel to answer the crowd?'],
 ['amos/5/18-24','amos/8/4-7','What followed the feast','The merchants in chapter 8 want the sabbath to end. How do their plans for the next day explain the LORD’s verdict on the music of their worship?'],
 ['obadiah/1/10-15','psalms/137/7-9','A brother at the gate','Put Edom’s actions in order from standing aside to cutting off escape. What did Edom say on the day of Jerusalem that the psalm asks the LORD to remember?'],
 ['jonah/3/4-10','jonah/4/1-11','Two acts of pity','What did God see when he spared Nineveh? Compare Jonah’s estimate of the gourd with the LORD’s final question about those within the city.'],
 ['micah/5/1-5','matthew/2/1-6','A small town and a ruler','How do the chief priests and scribes identify Bethlehem? Compare the Governor who “shall rule my people Israel” in Matthew 2:6 with the ruler who “shall stand and feed” in Micah 5:2–4.'],
 ['nahum/1/1-15','jonah/3/4-10','Nineveh and Judah','Which book records the city’s response to preaching? Identify the people invited to keep their feasts in Nahum and the danger from which they are delivered.'],
 ['habakkuk/2/1-5','habakkuk/3/16-19','What waiting costs','The prophet has been told to wait. How does his last inventory of field, fold and stall give that instruction a particular cost?'],
 ['zephaniah/3/8-13','zephaniah/3/14-20','The city that sings','Compare the command to wait with the command to sing. In verse 15, what has been taken away, who has been cast out and who is now in the midst of the people?'],
 ['haggai/1/2-11','ezra/5/1-5','Whose house can wait?','What did the people say about the time to build? Compare the reason Haggai gives for their lack with what Ezra records after the work resumes.'],
 ['zechariah/9/9-12','john/12/12-16','When the disciples remembered','List the details John relates to the entry into Jerusalem. What does he tell us about when the disciples understood the connection with the written word?'],
 ['malachi/3/1-6','mark/1/1-8','Preparing the way','Distinguish the messenger who prepares the way from the Lord who comes to his temple. Which work does Mark show John performing at the Jordan?']
];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(url,label)=>'<a href="'+url+'">'+escape(label)+'</a>';
const title=(g,n)=>(g.id==='psalms'?'Psalm':g.name)+' '+n;
const start=g=>g.offset-g.number+1;
const route=(g,n)=>root+'/'+g.id+(n?'/'+n:'');
const commentary=(g,n)=>testament.oldNotes[g.id+'/'+n];
function ref(path){
 const [id,c,v]=path.split('/');
 const g=books.find(b=>b.id===id);
 return link('/bible/'+id+'/'+c+'#v'+v,title(g,c)+':'+v.replace('-','–'));
}
const view=(title,description,body)=>({title,description,body,section:'Courses',cls:'medium ot-school'});
const listData=escape(JSON.stringify(old.map(g=>[g.id,g.name,g.chapters])));
function index(){
 const covered=Object.values(testament.oldNotes).reduce((s,n)=>s+n,0);
 return view('School of Old Testament Studies','Follow the Law, history, poetry and prophets in the King James Bible.',`
 <nav class="crumb"><a href="/courses">Academy</a> &nbsp; / &nbsp; Old Testament</nav>
 <header><p class="eyebrow">Genesis to Malachi &nbsp; · &nbsp; King James Bible</p>
 <h1>School of Old Testament Studies</h1>
 <p class="lead">Begin with a question in the text. Follow three readings through a chapter, then compare its argument with the testimony of another passage.</p></header>
 <div class="ot-continue" data-range="1,929" data-books="${listData}">
 <p class="eyebrow">39 books &nbsp; · &nbsp; 929 chapters</p><p id="ot-status" role="status">Start anywhere. The chapter reviews are independent of diploma requirements.</p>
 <div class="actions"><a class="primary" id="ot-next" href="/old-testament/genesis/1">Begin Genesis 1</a><a href="/my-study#today-settings">Plan daily lessons</a><a href="#commentaries">Verse commentary</a></div></div>
 <nav class="ot-sections" aria-label="Divisions">${sections.map(([name],i)=>link('#division-'+i,name)).join('')}</nav>
 ${sections.map(([name,a,z,question],i)=>`<section id="division-${i}"><h2>${name}</h2><p>${question}</p><ul class="ot-books">${old.slice(a,z).map(g=>`<li><a href="${route(g)}"><strong>${g.name}</strong><span>${escape(seminars[g.number-1][2])}</span><small data-ot-book="${start(g)+1},${g.chapters}">${g.chapters} chapter${g.chapters>1?'s':''}</small></a></li>`).join('')}</ul></section>`).join('')}
 <section id="commentaries"><p class="eyebrow">Original verse commentary</p><h2>Read beside the KJV</h2>
 <p>All 929 chapters have lessons. Veymont’s verse-by-verse commentary currently covers ${covered.toLocaleString('en-US')} of the 23,145 Old Testament verses. Each link below opens the notes at the first verse.</p>
 ${old.filter(g=>commentary(g,1)).map(g=>'<h3>'+g.name+'</h3><nav class="chapters">'+g.studies.map((_,i)=>commentary(g,i+1)?link('/bible/'+g.id+'/'+(i+1)+'#comment-1',i+1):'').join('')+'</nav>').join('')}
 <p><a href="/old-testament/exodus#first-readings">Four readings in Exodus 1–4</a></p>
 <p><a href="/new-testament">Continue to New Testament studies</a></p></section>`);
}
function exodusReadings(){
 const online=Object.keys(viewingGuide.people||{}).length>0;
 const readings=[
  ['The midwives and the king',17,'Whom did Shiphrah and Puah fear? Compare their decision with the choice Moses’ parents made.','hebrews/11/23'],
  ['A cry from Egypt',24,'What covenant did God remember when he heard Israel groan? Find the promise he had made to Abram.','genesis/15/13-16'],
  ['The call at the bush',12,'How does the LORD answer Moses’ question about his fitness to go to Pharaoh? How does Stephen describe the man God sent?','acts/7/30-35'],
  ['When the people heard',31,'What moved the people to bow their heads and worship? What burden would later keep them from hearkening to Moses?','exodus/6/9']
 ];
 return `<section class="ot-journey" id="first-readings" aria-labelledby="ot-journey-title">
 <p class="eyebrow">Four readings &nbsp; · &nbsp; Exodus 1–4</p>
 <h2 id="ot-journey-title">From bondage to the burning bush</h2>
 <p>Begin with Joseph’s last words in ${ref('genesis/50/24-26')}. As you read, watch for the promise that God would visit his people.</p>
 <ol>${readings.map(([name,v,question,paired],i)=>`<li><div><a class="ot-chapter" href="/bible/exodus/${i+1}">Exodus ${i+1}</a>
 <h3>${escape(name)}</h3><p>${escape(question)}</p>
 <p class="ot-pair">${link('/bible/exodus/'+(i+1)+'#comment-'+v,'Note on verse '+v)} <span>Compare ${ref(paired)}</span></p></div></li>`).join('')}</ol>
 <p>Follow Joseph’s request to ${ref('exodus/13/19')}. When Israel leaves Egypt, Moses takes Joseph’s bones with him.</p>
 <details><summary>Continue through Exodus 5–40</summary>
 ${[
  [5,11,1,'Pharaoh and the burdens of Israel','The demand for straw introduces the conflict over whom Israel will serve. Watch how the signs distinguish the people in Goshen.'],
  [12,18,13,'From the Passover to the wilderness','The blood marks the houses in Egypt. The song by the sea looks back on deliverance and forward to a sanctuary.'],
  [19,24,5,'The covenant at Sinai','Distinguish the words the people hear from the mountain, the judgments given through Moses and the book read before the people.'],
  [25,31,8,'Instructions for the sanctuary','The directions begin with the gifts and the purpose of the sanctuary. Work outward from the ark to the court.'],
  [32,34,11,'The calf and the renewed covenant','Moses appeals to the promises made to the fathers. The broken tables and their replacements mark the breach and the renewal.'],
  [35,40,21,'From freewill offerings to the cloud','Compare the craftsmen’s work with the instructions. The last scene explains why the next book opens with a voice from inside the tent.']
 ].map(([first,last,v,name,text])=>`<h3>${name} · Exodus ${first}–${last}</h3><p>${text}</p><p class="ot-pair">${link('/bible/exodus/'+first+'#comment-'+v,'Note on Exodus '+first+':'+v)} ${online?link('/watch/passages#exodus/'+first+'/'+v,'Watch the lesson'):''}</p>`).join('')}
 </details></section>`;
}
function book(g){
 const [a,b,topic,prompt,...context]=seminars[g.number-1];
 return view(g.name+' · Old Testament studies',g.intro,`
 <nav class="crumb">${link(root,'Old Testament studies')} &nbsp; / &nbsp; ${g.name}</nav>
 <p class="eyebrow">Book ${g.number} of 39</p><h1>${g.name}</h1><h2>${escape(g.theme)}</h2><p class="lead">${escape(g.intro)}</p>
 <div class="ot-continue" data-books="${listData}" data-range="${start(g)+1},${g.chapters}"><p id="ot-status" role="status">Choose a chapter or begin with the seminar.</p>
 <div class="actions"><a class="primary" id="ot-next" href="${route(g,1)}">Begin ${title(g,1)}</a><a href="#seminar">Book seminar</a><a href="/watch/sermon-${g.id}">Read the sermon</a></div></div>
 ${g.id==='exodus'?exodusReadings():''}
 <section id="seminar"><p class="eyebrow">Book seminar</p><h2>${escape(topic)}</h2><p>${[a,...context,b].map(ref).join(' &nbsp; · &nbsp; ')}</p><p>${escape(prompt)}</p>
 <p class="small">Read each passage in its own chapter before comparing. Try to explain which words support the connection and where the comparison ends. Any writing is optional.</p></section>
 ${g.units.map(([first,name,note],i)=>{
  const count=(g.units[i+1]?.[0]||g.chapters+1)-first;
  return `<section><h3>${escape(name)}</h3><p>${escape(note)}</p>
   <nav class="chapters" aria-label="Chapters ${first} to ${first+count-1}">${Array.from({length:count},(_,j)=>`<a data-ot-n="${start(g)+first+j}" href="${route(g,first+j)}" aria-label="${title(g,first+j)}">${first+j}</a>`).join('')}</nav></section>`;
 }).join('')}
 <p>${link('/courses/'+g.id,'Full course and optional paper')} &nbsp; · &nbsp; ${link('/close-reading/'+g.id,'Close readings')}</p>`);
}
async function chapter(g,c,asset,gb){
 const companion=await asset('/companions/'+g.id+'-'+c+'.json'),study=g.studies[c-1];
 const n=start(g)+c,bible='/bible/'+g.id+'/'+c,close='/close-reading/'+g.id+'/'+c;
 const [v,ask,correct,...others]=study.check,answer=(n+Math.floor(n/4))%3;
 others.splice(answer,0,correct);
 const next=c<g.chapters?route(g,c+1):g.number<39?route(old[g.number],1):root;
 return view(title(g,c)+' · '+companion.title,companion.intro,`
 <nav class="crumb">${link(root,'Old Testament studies')} &nbsp; / &nbsp; ${link(route(g),g.name)}</nav>
 <p class="eyebrow">${title(g,c)} &nbsp; · &nbsp; Study ${n} of 929</p><h1>${escape(companion.title)}</h1>
 <p class="lead">${escape(companion.intro)}</p>
 <div class="actions"><a class="primary" href="${bible}">Read ${title(g,c)}</a>${commentary(g,c)?link(bible+'#comment-1','Verse commentary'):''}${link(route(g)+'#seminar','Book seminar')}</div>
 <section><h2>Read the chapter closely</h2><p>${escape(study.question)}</p>
 ${companion.sessions.map((s,i)=>`<details class="ot-reading"><summary><small>Verses ${s.range.replace('-','–')}</small> ${escape(s.title)}</summary>
 <p>${link(bible+'#v'+s.range,title(g,c)+':'+s.range.replace('-','–'))} &nbsp; · &nbsp; ${ref(s.paired)}${!gb&&commentary(g,c)?' &nbsp; · &nbsp; '+link(bible+'#comment-'+s.range.split('-')[0],'Verse notes'):''}</p>
 ${s.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')}
 <p>Compare ${ref(s.further)}. ${link(close+'/'+(i+1),'Open the full reading')}</p></details>`).join('')}
 </section><section><h2>Check your reading</h2><p>${escape(study.note)}</p>
 <form id="ot-check" data-n="${n}" data-correct="${answer}" data-verse="${v}">
 <fieldset><legend>${escape(ask)}</legend>${others.map((x,i)=>'<label><input required type="radio" name="choice" value="'+i+'"> '+escape(x)+'</label>').join('')}</fieldset>
 <div class="actions"><button type="submit" class="primary">Check my answer</button>${gb?'Consult verse '+v:link(bible+'#v'+v,'Check verse '+v)}</div>
 <p role="status" id="ot-status"></p></form>
 <div class="actions">${link('/my-study#daybook','Return to My Study')}${link(next,n<929?'Next chapter':'Review all books')}${link(close+'/4','Optional case study')}</div></section>`);
}
export async function oldPage(path,asset,gb){
 if(path===root)return index();
 const [,id,c]=/^\/old-testament\/([a-z0-9-]+)(?:\/([1-9]\d{0,2}))?$/.exec(path)||[];
 const g=old.find(b=>b.id===id);
 if(!g||+c>g.chapters)return null;
 return c?chapter(g,+c,asset,gb):book(g);
}
