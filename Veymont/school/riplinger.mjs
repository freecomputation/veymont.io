// Only Veymont's original lesson travels in the independent edition.
// AV Publications keeps the PDFs on its own domain. The film stays at YouTube.
const excerpts=[
  ['Contents and opening chapters','2022/10/Look-Inside-New-Age-Bible-Versions-TOC-49.pdf'],
  ['Manuscripts and editions','2022/10/Look-Inside-New-Age-Bible-Versions-PP534-568.pdf'],
  ['Reading and understanding the Bible','2022/10/Look-Inside-New-Age-Bible-Versions-PP693-707.pdf'],
  ['Chapter 11 on readability','2023/10/The-King-James-Bible-is-the-Easiest-to-Read-Chapter-11-NEW-AGE-BIBLE-VERSIONS.pdf']
];
export const riplingerNotice='An independent film by 411KJB about Gail Riplinger. YouTube flags the use of AI in this film. The filmmakers describe their work as unaffiliated with Riplinger.';
export function riplingerGuide(gb=false,portable=false){
 const verse=(label,path)=>gb?label:`<a class="citation" href="/bible/${path}">${label}</a>`;
 const source=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
 return `<section id="study" aria-labelledby="ga-title">
 <p class="eyebrow">Veymont reading guide &nbsp; · &nbsp; King James Bible</p>
 <h2 id="ga-title">Reading <i>New Age Bible Versions</i></h2>
 <p>G. A. Riplinger argues that changes in Bible wording can affect how a reader understands the person and work of Christ. Choose one of her comparisons to examine. Keep a page number or film time beside it so another reader can find the same claim.</p>
 <p>This is an independent Veymont lesson. You can work through all four readings with the KJV alone. Open the discussion after forming your own answer.</p>
 <nav class="actions" aria-label="Reading guide"><a href="#ga-names">Names</a><a href="#ga-son">Sonship</a><a href="#ga-text">Witnesses</a><a href="#ga-words">Readability</a><a href="#excerpts">Publisher excerpts</a></nav>
 <section class="unit" id="ga-names"><p class="eyebrow">I &nbsp; · &nbsp; Who is speaking?</p>
 <h3>A king brought low and a King who speaks</h3>
 <p>Start with ${verse('Isaiah 14:4–8','isaiah/14#v4-8')} before reading ${verse('Isaiah 14:12–16','isaiah/14#v12-16')}. Name the subject of the proverb. List the things he says he will do. Who actually decides his end?</p>
 <p>Turn to ${verse('Revelation 22:16','revelation/22#v16')}. Copy the speaker’s name and each title he gives himself. Then check ${verse('Job 38:4–7','job/38#v4-7')}. How many morning stars are in that scene?</p>
 <details><summary>Compare your reading</summary><p>Isaiah names the king of Babylon, addresses Lucifer and traces a proud ambition ending in abasement. Readers who see Satan behind the king should show how they arrive at that further application. Jesus identifies himself in Revelation and claims Davidic descent and authority. Job uses a plural expression in a scene of rejoicing. A shared image alone cannot make all its subjects the same person.</p></details></section>
 <section class="unit" id="ga-son"><p class="eyebrow">II &nbsp; · &nbsp; A word in its setting</p>
 <h3>What does John say about the Son?</h3>
 <p>Mark every occurrence of <i>only begotten</i> in ${verse('John 1:14–18','john/1#v14-18')} and ${verse('John 3:16–18','john/3#v16-18')}. Compare ${verse('John 1:12–13','john/1#v12-13')}. Who receives power to become a son? Who is already with the Father?</p>
 <details><summary>Trace the distinction</summary><p>John distinguishes those born of God from the Son who declares the Father and is given for the world. Compare ${verse('John 17:5','john/17#v5')} for the glory the Son had with the Father before the world existed. In your notes, separate what a particular word contributes from what the entire Gospel teaches about him.</p></details></section>
 <section class="unit" id="ga-text"><p class="eyebrow">III &nbsp; · &nbsp; A passage under examination</p>
 <h3>Philip and the traveller</h3>
 <p>Read ${verse('Acts 8:30–39','acts/8#v30-39')}. Trace the movement from the Scripture in the traveller’s hands to his confession in verse 37. What question does Philip answer first? What question does the traveller ask at the water?</p>
 <details><summary>Separate two kinds of evidence</summary><p>The KJV gives the confession of Jesus Christ as the Son of God between the request for baptism and the stopping of the chariot. The sequence matters for teaching this passage. A historical claim about a particular manuscript requires different evidence. Record its name, the precise location and what can actually be read there. A page in a modern printing tells you what its editors printed.</p></details></section>
 <section class="unit" id="ga-words"><p class="eyebrow">IV &nbsp; · &nbsp; Read aloud</p>
 <h3>Can a short word be hard?</h3>
 <p>Read ${verse('1 Thessalonians 4:13–18','1-thessalonians/4#v13-18')} to a partner. Ask what <i>prevent</i> means in verse 15. Which group moves first in verse 16? What happens together in verse 17?</p>
 <details><summary>Check the meaning</summary><p>Those still living at the Lord’s coming do not go before the dead in Christ. The order given in verses 16 and 17 supplies the sense of <i>prevent</i>. A score based on word or sentence length cannot tell you whether the hearer recognized that meaning. Try reading the paragraph again and ask your partner to explain the comfort at its close.</p></details></section>
 <section class="unit"><p class="eyebrow">For your notebook</p><h3>Give a reason for your conclusion</h3>
 <p>In your own words, state one claim from the reading. Give its source, the KJV passage in context, the strongest evidence you found and one question the evidence leaves open. Finish with a paragraph you could teach to someone who has never read the book.</p>
 <div class="actions"><a href="/writing">Writing desk</a><a href="/bible">Open the Bible</a></div></section>
 <section class="unit" id="excerpts"><p class="eyebrow">Sources &nbsp; · &nbsp; A.V. Publications</p>
 <h3>Selections from the book</h3>
 <p>These free PDF selections open at the publisher in a new tab. They include other translations for comparison. Check the edition in each file before citing a page number.</p>
 <ul>${excerpts.map(([label,path])=>`<li>${source('https://avpublications.com/wp-content/uploads/'+path,label+' (PDF)')}</li>`).join('')}</ul>
 <p class="small">${source('https://avpublications.com/freebies/','Publisher’s reading list')}${portable?' · The reading guide works offline. Publisher files require a connection.':''}</p>
 </section></section>`;
}
