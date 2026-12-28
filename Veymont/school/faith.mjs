import {books} from '../.local/data.mjs';
import {ornament,words} from './reading.mjs';

const beliefs = [
  ['I am a Christian.', ['acts',11,26]],
  ['I believe there is one true and living God, and beside him there is no other.', ['isaiah',45,5]],
  ['I believe that the Lord Jesus Christ is GOD manifest in the flesh.', ['1-timothy',3,16], ['john',20,28]],
  ['I believe that Jesus Christ was born of a virgin and lived a sinless life.', ['matthew',1,23], ['hebrews',4,15]],
  ['I believe that Jesus Christ shed his blood and died for my sins, was buried, and rose again the third day according to the scriptures.', ['romans',5,9], ['1-corinthians',15,3,4]],
  ['I have received the Lord Jesus Christ as my personal Saviour.', ['john',1,12]],
  ['I believe that salvation is by grace through faith, apart from works.', ['ephesians',2,8,9]],
  ['I place my trust in the finished work of Jesus Christ alone for my salvation.', ['john',19,30], ['acts',4,12]],
  ['I believe that Jesus Christ will return.', ['acts',1,11]],
];

function reference([id,chapter,start,end],gb) {
  const label=books.find(book=>book.id===id).name+' '+chapter+':'+start+(end?'–'+end:'');
  return gb?label:`<a href="/bible/${id}/${chapter}#v${start}">${label}</a>`;
}
function citations(refs,gb) {
  return refs.map(ref=>reference(ref,gb)).join(' <span aria-hidden="true">·</span> ');
}

function passages(asset,gb) {
  const cache=new Map();
  return async (id,chapter,start,end=start)=>{
    const cite=reference([id,chapter,start,end===start?null:end],gb);
    if(gb)return `<p class="faith-cite">${cite} · KJV</p>`;
    if(!cache.has(id))cache.set(id,asset('/scripture/'+id+'.json'));
    const verses=(await cache.get(id))[chapter-1];
    const lines=[];
    for(let n=start;n<=end;n++){
      const number=end===start?'':'<sup>'+n+'</sup> ';
      lines.push(`<p>${number}${words(id,chapter,n,verses[n-1])}</p>`);
    }
    return `<figure class="faith-passage"><blockquote>${lines.join('')}</blockquote><figcaption class="faith-cite">${cite} · KJV</figcaption></figure>`;
  };
}

function heading(label,title,gb) {
  return `<header class="faith-heading"><p class="eyebrow">${label}</p><h1>${title}</h1>${ornament()}</header>
    ${gb?'<p class="small faith-region">Please read the passages in your own King James Bible. <a href="/standards#rights">Why only references appear here</a></p>':''}`;
}

// The portable edition substitutes a reading-only ending at build time.
export function testimony(){return ''}
function affirmation(){return '<div class="faith-action"><p>Salvation is the gift of God. This declaration is voluntary. This independent edition is for reading only and counts no declarations.</p></div>'}

export async function declarationPage(asset,gb) {
  const passage=passages(asset,gb);
  return `<article class="faith-leaf declaration-leaf">
    ${heading('A personal testimony','Declaration of Faith',gb)}
    ${await passage('romans',10,10)}
    <p class="faith-intro">I freely and sincerely make this declaration.</p>
    <ul class="faith-beliefs">${beliefs.map(([line,...refs])=>
      `<li><span>${line}</span><small>${citations(refs,gb)}</small></li>`).join('')}</ul>
    ${affirmation()}
    <p class="faith-question"><a href="/gospel">What must I do to be saved?</a><span>Read the Gospel in the King James Bible</span></p>
  </article>${testimony()}`;
}

const readings = [
  {
    id:'sin', title:'Why do I need a Saviour?',
    intro:'The keeper had fastened Paul and Silas in the stocks. Yet the man who held the keys was the one who asked to be saved. Paul has already spoken of Jews and Gentiles when he writes the word “all” in Romans.',
    texts:[['romans',3,23],['romans',6,23]],
    note:'Wages are what a worker has earned. A gift comes at the giver’s expense. Read the second verse again. Which of the two does Paul call eternal life, and through whom does it come?',
    read:[['romans',3,19,26]],
  },
  {
    id:'christ', title:'Who is the Lord Jesus Christ?',
    intro:'John begins his account of Jesus before the world was made. Follow the name he uses in the first verse through to verse 14.',
    texts:[['john',1,1],['john',1,14],['john',20,28]],
    note:'The Word who was with God and was God came among us in flesh. At the other end of John’s account, Thomas sees the risen Jesus. Notice whom Thomas is addressing when he answers. Then read why John chose to record this meeting.',
    read:[['john',20,24,31],['1-timothy',3,16]],
  },
  {
    id:'cross', title:'What did Christ do for me?',
    intro:'Paul reminds the Corinthians of the gospel he preached to them. It concerns something that has already happened.',
    texts:[['1-corinthians',15,3,4],['romans',5,8,9]],
    note:'Paul tells us both that Christ died and why he died. He bore our sins. His blood was shed while we were still sinners. His burial and resurrection matter so much that Paul asks his readers to consider where they would stand if Christ had stayed in the grave.',
    read:[['1-corinthians',15,12,20],['john',19,28,30]],
  },
  {
    id:'grace', title:'Can I earn this gift?',
    intro:'Read all three verses together. In the first two, look for the source of salvation. In the third, look for the place Paul gives to good works.',
    texts:[['ephesians',2,8,10]],
    note:'Grace is God’s favour toward the undeserving. Faith rests on what Jesus Christ has done. Good works belong in the life God gives us. They cannot pay for that life. Even the jailer’s kindness in washing the prisoners’ wounds came after he heard the answer to his question.',
    read:[['titus',3,4,7],['acts',16,32,34]],
  },
  {
    id:'believe', title:'How do I receive Christ?',
    intro:'Go back to the jailer. Paul and Silas directed him to a person. John explains what it means to receive that person.',
    texts:[['john',1,12],['romans',10,9,10],['romans',10,13]],
    note:'Acknowledge your sin before God. Turn to the Lord Jesus Christ and trust him alone, believing that he died for your sins and rose again. Call upon him in your own words. There is no prescribed wording to get right. The Saviour you are calling upon is the one who saves.',
    read:[['acts',20,21],['john',6,37]],
  },
  {
    id:'assurance', title:'Where can I find assurance?',
    intro:'When you wonder whether you have eternal life, read John’s testimony about where that life is found. Who is his letter addressed to, and what does he want them to know?',
    texts:[['1-john',5,11,13]],
    note:'John points his readers to the Son of God. When feelings change, come back to God’s testimony about his Son. Read the Gospel of John from the beginning. Ask the Lord to teach you, and seek out believers who will open the Scriptures with you.',
    read:[['john',5,24],['john',10,27,30]],
  },
];

export async function gospelPage(asset,gb) {
  const passage=passages(asset,gb);
  const sections=await Promise.all(readings.map(async item=>`
    <section class="faith-lesson" id="${item.id}">
      <h2>${item.title}</h2><p>${item.intro}</p>
      ${(await Promise.all(item.texts.map(ref=>passage(...ref)))).join('')}
      <p>${item.note}</p><p class="faith-next">Read alongside &nbsp; ${citations(item.read,gb)}</p>
    </section>`));
  return `<article class="faith-leaf gospel-leaf" id="begin">
    ${heading('The Gospel · A King James Bible study','What must I do to be saved?',gb)}
    <p>At midnight in Philippi, two prisoners prayed and sang. An earthquake shook the prison, the doors opened, and the keeper drew his sword. He thought every prisoner had escaped. Paul called out to stop him. They were all still there.</p>
    ${await passage('acts',16,30,31)}
    <p>The keeper asked what he must do. Paul and Silas told him whom to believe. They went on to speak the word of the Lord to everyone in his house. Read the whole account in ${reference(['acts',16,25,34],gb)}.</p>
    <nav class="faith-contents" aria-label="Study questions"><h2>Follow the passages</h2>
      ${readings.map(item=>`<a href="#${item.id}">${item.title}</a>`).join('')}
    </nav>
    ${sections.join('')}
    <section class="faith-end"><h2>Continue reading</h2>
      <p>${gb?'Read John 1 in your Bible':'<a href="/bible/john/1">Begin with John 1</a>'} and follow the first disciples as they meet Jesus. What do they tell the next person they find?</p>
      <p>If you already trust Christ and would like to say what you believe, you may read the <a href="/declaration">Declaration of Faith</a>. It is entirely voluntary. You can finish your study here.</p>
      <a class="small" href="#begin">Return to the opening passage</a>
    </section>
  </article>`;
}
