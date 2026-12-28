import {portalData,portalLink} from './portal.mjs';
import {assets,guides,guided,closeReadings,themes} from '../.local/data.mjs';
import {dailyCard} from './guided.mjs';
import {citationText,citationTray} from './margins.mjs';

// The study page never needs to receive a reader's saved text or preferences.
const canon=guides.map(g=>[g.id,g.name,g.studies.map(s=>s.length),closeReadings[g.id]?.rows.length||0]);
const subjects=themes.filter(t=>t.term).map(t=>[t.term.id,t.slug,t.subject,t.lessons.map(l=>l.title)]);
const titles=guided.flatMap(unit=>unit.lessons.map(lesson=>lesson.title));
const data=value=>JSON.stringify(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const pairs=[
 ['A fire by the water','John 18:15–18','John 21:7–13','Peter stands beside two fires. Who is with him at each one, and what does Jesus have ready on the shore?'],
 ['A road home','Ruth 1:15–18','Ruth 4:13–17','Listen to Ruth’s promise on the road and to the women speaking to Naomi in Bethlehem. What do the women see in Ruth?'],
 ['What the shepherd does','Psalm 23:1–4','Luke 15:3–7','Follow each shepherd from one action to the next. Which picture would you share with someone who feels far from home?'],
 ['Who gets to eat?','Leviticus 19:9–10','Ruth 2:14–16','Read the law about the edges of a field. What does Boaz ask his workers to do for Ruth beyond leaving those edges alone?'],
 ['Hands at work','Exodus 17:10–13','Galatians 6:1–5','Which burden can Aaron and Hur share with Moses? Read Paul’s two sayings about burdens together. What can one person do for another?'],
 ['The sound of a name','1 Samuel 3:7–10','John 20:14–18','Samuel thinks Eli has called him. Mary thinks she is speaking to the gardener. What helps each one recognise the speaker?'],
 ['When the storm rises','Psalm 107:23–31','Mark 4:35–41','Listen to the sailors and the disciples when the waves rise. What question do the disciples still have when the wind falls?']
];
const readings=pairs.map(([title,a,b,prompt],i)=>`<article${i?' hidden':''}>
 <h2>${title}</h2><p>${prompt}</p>
 <div class="study-refs">${citationText(a)}<span aria-hidden="true"> &amp; </span>${citationText(b)}</div>
 </article>`).join('');
function line(key,area,path,initial,description){
 return `<div class="study-line"><div><a href="${path}">${area}</a><small id="ms-${key}-info">${description}</small></div>
 <a class="study-continue" id="ms-${key}" href="${initial}">Begin</a></div>`;
}

export function myStudy(gb=false){
 const body=`<div id="my-study" data-canon="${data(canon)}" data-lessons="${data(titles)}">
 ${portalData}
 <header class="frontis jerome"><div>
 <p class="eyebrow" id="ms-welcome">Welcome to Veymont</p><h1>My Study</h1>
 <p id="ms-intro">Take a little time with a passage. You can pick up here when you return.</p>
 <a id="ms-bible" href="/bible">Open the Bible</a>
 </div></header>
 <section id="continue-study" aria-labelledby="continue-title" hidden>
 <h2 id="continue-title" tabindex="-1">Continue where you left off</h2>
 <ul id="recent-places"></ul>
 <button type="button" class="text-button" id="show-places" aria-expanded="false" aria-controls="recent-places" hidden>Show all saved places</button>
 <p class="small" id="places-status" role="status"></p>
 <details><summary>Saved places on this device</summary>
 <p class="small">Keep up to 200 reading and playback positions in this browser. The six most recent appear first. Anyone using this browser profile can see them. Position sync is optional and separate from your notebook backup.</p>
 <label><input type="checkbox" id="save-places"> Remember my place automatically</label>
 <button type="button" id="erase-places" class="text-button">Clear saved places</button>
 <a href="/my-stats#record-page">Study record</a>
 </details></section>
 <nav class="vm-tools-row" aria-label="Study tools">${portalLink}<a href="/offline">Offline shelf</a><a href="/my-stats">Study record</a></nav>
 <section id="daybook" hidden aria-labelledby="today-heading" data-subjects="${data(subjects)}">
 <header><div><p id="today-date" class="eyebrow"></p><h2 id="today-heading">Today’s study</h2></div><a href="/my-stats#transcript">My transcript</a></header>
 <p id="today-total" role="status"></p>
 <ol id="today-list"></ol>
 <div class="today-actions"><a id="today-go" class="primary" href="/guided/plan">Begin today’s study</a>
 <a href="/guided/plan#schedule">Bible schedule</a><a href="/guided/plan#school">Curriculum</a></div>
 <p id="today-next" class="small"></p>
 <details id="today-settings"><summary>Choose my study plan</summary>
 <form id="today-form">
 <label>Daily reading<select name="track"><option value="bible">Through the Bible</option><option value="diploma">Independent diplomas</option><option value="old">Old Testament studies</option><option value="nt">New Testament studies</option><option value="guided">Guided Study</option></select></label>
 <label>Time available<select name="minutes"><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></label>
 <label>Study intensity<select name="level"><option value="1">One reading session</option><option value="2">Reading and coursework</option><option value="3">In-depth study and practice</option></select></label>
 <label>Preferred subject<select name="subject"><option value="0">Curriculum or next course</option>${subjects.map(([id,,title])=>'<option value="'+id+'">'+title+'</option>').join('')}</select></label>
 <p class="small">For a diploma, set your study days in the <a href="/my-study/portal#calendar">student portal</a>. Subject and intensity apply to the other reading plans. The time is a guide. Your reading comes first. A longer assignment can take more than one sitting. A subject choice changes the suggested lessons here, leaving your course calendars intact. These preferences stay in this browser.</p>
 <div><button class="primary" type="submit">Save plan</button> <button type="button" id="today-reset">Use default plan</button></div></form>
 </details><p role="status" class="small" id="today-notice"></p>
 </section>
 <section class="term-resume fm-study"><h2><a href="/curriculum">Independent diplomas</a></h2><p>Plan your diploma studies, check results and review missed subjects in the <a href="/my-study/portal">student portal</a>. All exams are open-book.</p><a data-ia-next href="/curriculum/1/1">Begin Year 1</a> &nbsp; · &nbsp; <a href="/curriculum/awards">My diplomas</a></section>
 <div id="ms-other"><details id="ms-plans" open><summary>Other reading plans</summary>
 ${dailyCard()}
 <section class="term-resume"><h2><a href="/old-testament">School of Old Testament Studies</a></h2><p>Genesis through Malachi in 929 chapter studies.</p></section>
 <section class="term-resume"><h2><a href="/new-testament">School of New Testament Studies</a></h2><p data-nt-report>Five days a week, from Matthew to Revelation.</p><a href="/new-testament/plan">See my plan</a></section>
 </details></div>
 <nav class="study-shortcuts" aria-label="My study shortcuts">
 <a href="/my-stats">Study record <small>Progress and time</small></a>
 <a href="/notebook">My Notebook</a><a href="/sermons">Sermon preparation</a><a href="/writing">Writing desk</a>
 </nav>
 <div class="study-spread">
 <section aria-labelledby="ms-study-heading"><h2 id="ms-study-heading">My reading</h2>
 ${line('guided','Guided Study','/guided','/guided/1','One short passage and three questions')}
 ${line('course','Book courses','/courses','/courses/genesis/1','Follow a book chapter by chapter')}
 ${line('close','Close readings','/close-reading','/close-reading/genesis/1/1','Read slowly beside a second passage')}
 <div class="term-resume"><h3><a href="/seminary">Pastoral Seminary</a></h3><p class="small">Return to your case studies, examinations, papers and ministry practice.</p></div>
 <div class="term-resume" data-academic-list="${data(themes.filter(t=>t.term).map(t=>[t.term.id,t.slug,t.subject]))}">
 <h3><a href="/topics#subjects">Academic subjects</a></h3><div id="term-resume"><p class="small">Eleven open courses with a reading schedule, exam and paper.</p></div></div>
 <p class="small" id="ms-local">This browser saves your place. <a href="/notebook">Back up your work</a></p>
 <div class="actions small study-files"><a href="/guided/plan#schedule">Download a week</a><a href="/my-stats#transcript">My transcript</a></div>
 </section>
 <section aria-labelledby="ms-write"><h2 id="ms-write">My writing</h2>
 <p><a href="/notebook#find-writing">Search my notebook</a> for a passage, a phrase or a question.</p>
 <p>Open your <a href="/notebook#journal">commonplace book</a>, <a href="/notebook#long-work">course notes</a> or <a href="/notebook#my-verses">bookmarked verses</a>.</p>
 <p>Gather your notes into <a href="/sermons">a sermon</a> or arrange a <a href="/notebook#collection">study collection</a> to print and share.</p>
 <a id="ms-prepare" hidden></a>
 </section></div>
 <section class="study-pair" aria-label="A short study">
 <div class="study-pair-head"><p class="eyebrow">Two passages to read together</p>
 <div id="ms-picker" hidden>
 <button type="button" aria-label="Previous pairing" aria-controls="ms-pairs">Previous</button>
 <span id="ms-position"></span>
 <button type="button" aria-label="Next pairing" aria-controls="ms-pairs">Next</button></div>
 </div>
 <div id="ms-pairs" aria-live="polite" aria-atomic="true">${readings}</div>
 </section>
 <nav class="study-explore" aria-label="Explore Veymont"><h2>Explore</h2><a href="/bible">Bible</a><a href="/atlas">Biblical atlas</a><a href="/library">Library</a><a href="/desk-tools">Study Desk</a><a href="/watch">Lecture Hall</a><a href="/music">Study music</a></nav>
 </div>${gb?'':citationTray}<script src="${assets['study.js']}" defer></script>`;
 return {title:'My Study',section:'My Study',body,cls:'medium my-study'};
}
