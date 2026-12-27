import assert from 'node:assert/strict';
import fs from 'node:fs';

// Keep the essays in individual assets. Only their titles and chapter introductions
// belong in the school catalogue, which also supplies the course and reader links.
const volumes=[
 ['genesis','From creation to a coffin in Egypt','Who receives a blessing, and who else is meant to share in it? Follow that question from the creatures of the sea to a family waiting for God to bring them home.'],
 ['exodus','From the house of bondage to the dwelling of God','Pharaoh wants Israel to serve him. The LORD commands him to let Israel go and serve God. Follow the people from the brick kilns to the work of building a sanctuary. What changes about their labour, their rest and the One who lives among them?'],
 ['leviticus','At the door of the tabernacle','A voice calls to Moses from inside the tent. Who may come near? Follow the offerings through the hands of priests and families, then listen for the same Lord in the harvest field, at the scales and beside a neighbour in debt.'],
 ["numbers","Between two numberings","A generation sets out from Sinai. Beside Jordan the tribes are numbered again. Whose names do you still recognise? Follow the families through rebellion, judgement and mercy, until five daughters ask what will become of their father’s name in the land."],
 ["deuteronomy","The words Moses left with Israel","On the plains of Moab, Moses tells the story of a journey to the people who will cross Jordan without him. Listen for the child who will ask why the family keeps these commandments. What can his parents tell him about a deliverance he never saw?"],
 ["joshua","On the other side of Jordan","A heap of stones by a river is meant to start a conversation with a child. When Israel has fields, houses and vineyards of its own, what will that child need to remember? Read from the crossing of Jordan to the stone beneath the oak at Shechem."],
 ["judges","When there was no king in Israel","The book begins and ends with a question about who should go up first. By the end Israel is asking it about a brother. Read the words of the deliverers alongside the songs, vows and cries of the people who lived with the consequences."],
 ["ruth","From famine to the family of David","Two widows arrive in Bethlehem at barley harvest. One calls herself empty. Follow a meal shared with reapers, six measures of barley and a parcel of land to see how the family whose men have all died will have a place in the genealogy of a king."],
 ["1-samuel","Whose voice will the king hear?","A priest sees a woman moving her lips and cannot hear her prayer. A boy hears a voice in the night. Follow the question of listening from Shiloh to a king who says he feared the people and obeyed their voice."],
 ["2-samuel","The king and his house","David asks whether he should build a house for the LORD. The answer promises him a house of his own. Follow that word from the tent at Jerusalem into the rooms where the king’s children live, and listen to the voices that reach the king and the ones that go unheard."],
 ["1-kings","A heart to judge the people","Two women stand before Solomon with a single living child. A generation later a whole people stands before his son at Shechem. What makes a wise king? Listen to the petitioners in both hearings, then follow the prophets to a widow’s house and a vineyard beside a palace."],
 ["2-kings","The word of the LORD and the fall of two cities","A sick king sends messengers to ask whether he will live. A captive king puts off his prison clothes in Babylon. Between the two, listen to the words that come to kings and to people whose names we never learn. What becomes of those words when Samaria and Jerusalem fall?"],
 ["1-chronicles","The names behind the worship of Israel","A king and a keeper of a door both have a place in these records. Begin with Adam and follow the families into their towns and their work. When David hands the plans for the temple to Solomon, who is ready to sing, to guard a gate or to account for the vessels?"],
 ["2-chronicles","A prayer heard far from Jerusalem","Solomon kneels before the people and asks the LORD to hear a captive who prays towards this house. Follow that prayer from the new court, where whole families stand before God, to a prisoner in Babylon. When the house itself has burned, who will answer the call to go up to Jerusalem?"],
 ["ezra","The records of a people returning","What can a scribe recover? An inventory follows the vessels home from Babylon. A roll found in a distant palace lets the builders finish their work. Read to the last name in the book and ask whose story a register can tell, and whose voice you still wish you could hear."],
 ["nehemiah","What becomes of a city when the wall is finished?","A cupbearer asks how the people are faring and hears about a broken wall. Follow the builders from gate to gate. Listen for the cries of families in debt and, once the last breach is closed, for the sound of the book being read. What will it take for these neighbours to live together?"],
 ["esther","The night between two banquets","A queen has invited two men to supper again tomorrow. What could happen before the guests return? Keep a record of the letters that go out from the palace and the questions that reach it from the street. In the end, listen to the words a family is to pass on to its children."],
 ["job","When friends come to comfort","Job’s visitors sit beside him for seven days without a word. How do men who wept at the sight of their friend come to accuse him of taking bread from the hungry? Listen to each voice in turn, all the way to the prayer Job offers for them."],
 ["psalms","A prayer for every voice","A man who delights in the law is compared to a tree planted by water. A singer far from home misses the crowd on the way to worship. A city gives thanks for the strength of its gates. Listen for the moments when a single voice invites others to answer, and for the prayers that leave a congregation silent."],
 ["proverbs","Before you answer","A son is invited to share a purse. A buyer tells a seller what an article is worth and leaves the stall boasting about the bargain. A mother tells a king whose case he ought to hear. How does someone learn to recognise wise speech in time to act on it?"],
 ["ecclesiastes","What remains of a man’s labour?","Follow a man through his gardens and into the night when he lies awake thinking about who will inherit them. How does a teacher who sees so much vanity come to recommend a day’s work, a meal and a life shared with someone you love?"],
 ["song-of-solomon","The voice of my beloved","Listen at the window, at a door in the night and in a garden. Who is speaking, who is listening and who is still out of reach? Follow the two lovers and the daughters of Jerusalem to a question about what all the wealth of a household could buy."],
 ["isaiah","Whose voice will Jerusalem hear?","Two kings stand in need of counsel beside the same pool. One hears a prophet and the other sends officers to meet an invading army. Listen to the songs, taunts, questions and promises that reach this city, until a voice goes out from Jerusalem to the nations."],
 ["jeremiah","A word carried through the gates","A young man worries that he cannot speak. Later a king cuts his words into pieces and burns them. Follow the word of the LORD from a temple gate into a prison yard, a letter to families in Babylon and a gathering of refugees on the road to Egypt."],
 ["lamentations","Who will sit with the city?","A city once full of people sits alone. Someone describes her, then she speaks. Follow the change from watching a neighbour grieve to asking God together for a way home. Who is still speaking when the book ends?"],
];
const range=/^([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?$/;
function limits(s,where){
 const m=range.exec(s);assert(m,where+' · invalid range '+s);
 return [+m[1],+(m[2]||m[1])];
}
export function companions(books,canon){
 const papers=JSON.parse(fs.readFileSync('school/paper-examples.json','utf8'));
 const byID=new Map(books.map((b,i)=>[b.id,canon[i]]));
 // Check multiword quotations in the expository paragraphs. Writing prompts
 // also use speech marks for invented examples, titles and sentence starters.
 const normalize=s=>' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
 const kjv=normalize(canon.flat(2).join(' '));
 let checkedQuotes=0;
 function verifyQuotes(prose,where){
  for(const [,phrase] of prose.matchAll(/“([^”]+)”/gu)){
   if(!phrase.trim().includes(' '))continue;
   assert(kjv.includes(normalize(phrase)),where+' · Check the KJV wording of “'+phrase+'”');
   checkedQuotes++
  }
 }
 const choices=new Map(books.map(b=>[b.name,b.id]));
 choices.set('Psalm','psalms');
 const citations=new RegExp('\\b('+[...choices.keys()].join('|')+') ([1-9]\\d{0,2})(?::([1-9]\\d{0,2})(?:[–-]([1-9]\\d{0,2}))?)?\\b','g');
 function references(prose,where,shown=[]){
  const unique=new Map();
  for(const [title,name,c,a,z] of prose.matchAll(citations)){
   const id=choices.get(name),chapter=byID.get(id)[c-1];
   assert(chapter&&(!a||chapter[a-1])&&(!z||(+z>=+a&&chapter[z-1])),where+' · '+title);
   if(shown.some(key=>{
    const [book,n,vs]=key.split('/'),[first,last]=limits(vs,key);
    return a&&book===id&&n===c&&first<=+a&&last>=+(z||a)
   }))continue;
   const url='/bible/'+id+'/'+c+(a?'#v'+a:'');
   unique.set(url,title);
  }
  return [...unique]
 }
 const discussions={};
 for(const book of books){
  const filename='school/'+book.id+'-discussions.json';
  if(!fs.existsSync(filename))continue;
  const rows=JSON.parse(fs.readFileSync(filename,'utf8'));
  assert.equal(rows.length,book.chapters,filename);
  discussions[book.id]=rows
 }
 function discussion(id,chapter,book){
  const row=discussions[id][chapter-1],location=id+' '+chapter+' discussion';
  assert.equal(row.chapter,chapter,location);
  assert.equal(row.sessions.length,3,location);
  const [v,question,answer,review]=row.case;
  assert(Number.isInteger(v)&&book[chapter-1][v-1],location);
  for(const s of [row.intro,row.synthesis,question,answer,review]){
   unique(s,location);references(s,location)
  }
  let start=1;
  for(const [i,part] of row.sessions.entries()){
   const [a,z]=limits(part.range,location);
   if(id==='psalms'&&chapter===117&&i===2){assert.equal(start,3);start=1}
   assert(a===start&&a<=z,location);
   start=z+1;
   assert(part.title&&part.paragraphs.length===3&&part.paragraphs.join(' ').trim().split(/\s+/).length>=135,location);
   assert(part.paired!==part.further,location);
   for(const link of [part.paired,part.further]){
    const [id,c,verses,...etc]=link.split('/'),[first,last]=limits(verses,location);
    assert(!etc.length&&/^[1-9]\d*$/.test(c)&&first<=last&&byID.get(id)?.[c-1]?.[last-1],location+' '+link);
   }
   unique(part.prompt,location);references(part.prompt,location);
   for(const p of part.paragraphs){unique(p,location);verifyQuotes(p,location);references(p,location)}
  }
  assert.equal(start,book[chapter-1].length+1,location);
  return row;
 }
 const summaries={},seen=new Set(),dir='.sites-runtime/companions/';
 fs.rmSync(dir,{recursive:true,force:true});
 fs.mkdirSync(dir,{recursive:true});
 function unique(prose,where){
  assert(typeof prose==='string'&&prose.trim().length,where);
  const normalized=prose.trim().replace(/\s+/g,' ').toLowerCase();
  assert(!seen.has(normalized),where+' · repeated text '+prose.slice(0,60));
  seen.add(normalized)
 }
 assert.deepEqual(volumes.map(v=>v[0]),books.slice(0,volumes.length).map(b=>b.id),'Check the canonical order of volumes');
 for(const [id,heading,intro] of volumes){
  const book=byID.get(id),rows=[];
  assert(book&&!summaries[id],id);
  const fileOfCases='school/pastoral-'+id+'.json';
  const cases=fs.existsSync(fileOfCases)?JSON.parse(fs.readFileSync(fileOfCases,'utf8')):null;
  if(cases)assert.equal(cases.length,book.length,id+' · missing pastoral exercise');
  const pattern=new RegExp('^'+id+'-([0-9]+)-([0-9]+)\\.json$');
  for(const file of fs.readdirSync('school').sort()){
   const match=pattern.exec(file);if(!match)continue;
   const chapters=JSON.parse(fs.readFileSync('school/'+file,'utf8'));
   assert.equal(chapters.length,+match[2]-match[1]+1,file);
   for(const [i,row] of chapters.entries()){
    const {chapter,title,intro,sessions,synthesis}=row,where=id+' '+chapter;
    assert.equal(chapter,i+(+match[1]),file);
    assert(book[chapter-1]&&!rows[chapter-1],where);
    unique(title,where);unique(intro,where);unique(synthesis,where);
    assert.equal(sessions.length,3,where);
    row.references=references(synthesis,where);
    if(cases){
     const [verse,question,example,revision]=cases[chapter-1];
     assert(Number.isInteger(verse)&&book[chapter-1][verse-1],where);
     for(const value of [question,example,revision])unique(value,where);
     row.pastoral={verse,question,example,revision};
    }
    let position=1;
    for(const s of sessions){
     const loc=where+':'+s.range;
     const [a,z]=limits(s.range,loc);
     // Psalm 117 has just two verses. The third study reads the entire poem
     // again in the light of Paul's use of it in Romans 15.
     if(id==='psalms'&&chapter===117&&s===sessions[2]){
      assert.equal(position,3,loc);
      assert.deepEqual([a,z],[1,2],loc);
      assert.equal(s.paired,'romans/15/5-12',loc);
      s.reread=true;
     }else{
      assert.equal(a,position,loc);assert(z>=a,loc);position=z+1;
     }
     assert(s.title&&s.paragraphs.length>=2,loc);
     unique(s.prompt,loc);
     if(s.context){
      const {title,paragraphs,source,url}=s.context;
      assert(source&&new URL(url).protocol==='https:'&&paragraphs.length>=2,loc+' · historical note');
      unique(title,loc);
      for(const p of paragraphs){unique(p,loc);references(p,loc)}
     }
     for(const p of s.paragraphs){unique(p,loc);verifyQuotes(p,loc)}
     assert(s.paragraphs.join(' ').trim().split(/\s+/).length>=135,loc+' · short reading');
     s.references=references([...s.paragraphs,s.prompt].join(' '),loc,[id+'/'+chapter+'/'+s.range,s.paired]);
     if(s.further){
      const [target,c,vs,...rest]=s.further.split('/'),[start,end]=limits(vs,loc);
      const other=books.find(b=>b.id===target);
      assert(!rest.length&&/^[1-9]\d{0,2}$/.test(c)&&end>=start&&byID.get(target)?.[c-1]?.[end-1],loc+' · '+s.further);
      const url='/bible/'+target+'/'+c+'#v'+start;
      if(!s.references.some(([u])=>u===url)&&s.further!==s.paired)
       s.references.push([url,(target==='psalms'?'Psalm':other.name)+' '+c+':'+vs.replace('-','–')]);
     }
     const [target,c,verses,...extra]=s.paired.split('/');
     const [v,last]=limits(verses,loc);
     assert(!extra.length&&/^[1-9]\d{0,2}$/.test(c)&&last>=v&&byID.get(target)?.[c-1]?.[last-1],loc+' · '+s.paired);
    }
    assert.equal(position,book[chapter-1].length+1,where);
    if(discussions[id])row.discussion=discussion(id,chapter,book);
    rows[chapter-1]={chapter,title,intro};
    fs.writeFileSync(dir+id+'-'+chapter+'.json',JSON.stringify(row));
   }
  }
  assert.equal(rows.length,book.length,id);
  assert.equal(Object.keys(rows).length,book.length,id+' · missing chapters');
  assert(papers[id],id+' · missing annotated paper example');
  const [ref,title,sample,review,rewrite]=papers[id],where=id+' paper';
  const [ch,vs]=ref.split(':'),[a,z]=limits(vs,where);
  assert(book[ch-1]?.[z-1]&&a<=z,where);
  for(const value of [title,sample,review,rewrite]){unique(value,where);references(value,where)}
  const model={ch,a,z,title,sample,review,rewrite};
  summaries[id]={heading,intro,rows,model};
  console.log('Checked '+rows.length+' '+id+' chapters, '+book.flat().length+' verses, '+rows.length*3+' close readings and '+rows.length+' chapter exercises.');
 }
 console.log('Checked '+checkedQuotes+' multiword quotations against the KJV.');
 return summaries;
}
