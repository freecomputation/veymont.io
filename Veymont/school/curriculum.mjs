import {extended,paperNumber,annualItems,feedback} from './rigor.mjs';
import {independentPage,gradeStudy,pathway,studies} from './independent.mjs';
import {books} from '../.local/data.mjs';
import {years} from './syllabus.mjs';
import {papers} from './examinations.mjs';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(url,text)=>`<a href="${esc(url)}">${esc(text)}</a>`;
const root='/curriculum';
const route=(y,t)=>root+'/'+y+(t?'/'+t:'');
const terms=years.flatMap((year,i)=>year.terms.map((t,j)=>({y:i+1,t:j+1,title:t.title})));
const chapters=books.flatMap(b=>Array.from({length:b.chapters},(_,i)=>[b.id,i+1]));
const label=(id,c)=>books.find(b=>b.id===id).name+' '+c;
export function weekly(n){
 return chapters.slice(Math.floor(chapters.length*(n-1)/144),Math.floor(chapters.length*n/144));
}
function ref([id,c,v]){
 return {url:'/bible/'+id+'/'+c+'#v'+v,text:label(id,c)+':'+v.replace('-','–')};
}
function citation(r){const {url,text}=ref(r);return link(url,text)}
export function curriculumPaths(){
 return [root,...years.map((_,n)=>route(n+1)),...terms.map(m=>route(m.y,m.t))];
}
const record=`<a href="/curriculum/record">My four-year record</a>`;
function examLink(y){
 const url=y===5?root+'/final':route(y)+'/exam';
 return `<a data-exam-link="${y}" href="${url}">${y===5?'Comprehensive examination':'Year '+y+' examination'}</a>`;
}
function programme(){
 return `${pathway()}
 <section id="years"><p class="eyebrow">Level I &nbsp; · &nbsp; 144 weeks</p><h2>Four years of Bible study</h2>
 <p>Each year has three twelve-week terms and an examination. Follow the weekly readings here. Each term also links to a department test.</p>
 <div class="actions"><a class="primary" href="/curriculum/1/1" id="fm-start">Begin Year 1</a>${record}</div>
 <ol class="fm-years">${years.map((year,i)=>`<li><span class="eyebrow">Year ${i+1} <span data-standing="${i+1}"></span></span>
 <h2>${link(route(i+1),year.title)}</h2><p>${esc(year.aim)}</p><ol class="fm-terms">${year.terms.map((term,j)=>`<li>${link(route(i+1,j+1),term.department)}</li>`).join('')}</ol></li>`).join('')}</ol>
 <h2>The final examination</h2><p>The ${examLink(5)} brings together all twelve departments. Continue to the <a href="/curriculum/level/1">department checks and ministry cases</a> for your first diploma.</p></section>`;
}
const badge=key=>`<span class="fm-tick" data-mark="${key}" hidden>Reviewed</span>`;
function writing(key,title,task,criteria){
 const unit=key[0]==='u',min=unit?20:50;
 return `<details class="fm-work" id="work-${key}" data-work="${key}" data-min="${min}"><summary>Optional practice · ${esc(title)} ${badge(key)}</summary>
 <p>${esc(task)}</p>
 <label for="draft-${key}">Your ${unit?'response':'manuscript or précis'}</label>
 <p class="small" id="hint-${key}">Write here or bring your work from the ${link('/writing','writing desk')}. If you wrote on paper, enter a summary. To mark this optional exercise reviewed, enter ${min} words. It has no bearing on your results. Check the full assignment against the following requirements.</p>
 <textarea id="draft-${key}" aria-describedby="hint-${key}" rows="${unit?5:11}" maxlength="${unit?12000:60000}" autocomplete="off"></textarea>
 <fieldset><legend>Self-review</legend>${criteria.map(c=>`<label><input type="checkbox"> ${esc(c)}</label>`).join('')}</fieldset>
 <button type="button" class="primary" data-finish>Record my review</button>
 <button type="button" class="text-button" data-copy>Download writing</button>
 <p class="small" role="status"></p></details>`;
}
function yearPage(y){
 const year=years[y-1],p=year.project;
 return `<p class="eyebrow">Year ${y} of 4</p><h1>${esc(year.title)}</h1><p class="lead">${esc(year.aim)}</p>
 <p data-standing="${y}" class="small"></p>
 ${year.terms.map((term,j)=>`<section class="fm-term"><p class="eyebrow">Term ${j+1} &nbsp; · &nbsp; ${esc(term.department)}</p>
 <h2>${link(route(y,j+1),term.title)}</h2><p>${esc(term.aim)}</p><p class="small">Optional practice &nbsp; · &nbsp; ${esc(term.paper.title)}</p></section>`).join('')}
 <section id="project"><h2>Optional practice</h2><p>Explore the project if you wish. Skip directly to the examination below at any time.</p>
 ${writing('y'+y,p.title,p.task,p.criteria)}</section><h2>Annual examination</h2>
 <p>Earn at least 11 of 12 (90% minimum), open book. You may review your answers and sit another paper. Your best score stands.</p>
 <div class="actions">${examLink(y)} ${y<4?link(route(y+1),'Explore Year '+(y+1)):examLink(5)}</div>`;
}
const phases=['Read the passages','Compare the contexts','Study the lesson','Test your understanding'];
function week(w,u,i){
 const portion=weekly(w);
 const first=portion[0],last=portion.at(-1),span=label(...first)+'–'+(last[0]===first[0]?last[1]:label(...last));
 const task=[`Read ${citation(u.read[0])} and ${citation(u.read[1])}. Identify the speaker, audience and occasion in each passage.`,
  'Read both chapters in full. Identify one connection and one distinction between the passages.',
  'Work through '+link(u.study,u.studyTitle)+'. Check its argument against the assigned passages.',
  'Explain the connection to yourself and check your conclusion against both passages. You may skip the writing exercise.'][i];
 return `<details class="fm-week" id="week-${w}" data-week="${w}"><summary>Week ${1+(w-1)%12} &nbsp; · &nbsp; ${esc(span)} <span class="fm-tick" hidden data-mark="w${w}">Read</span></summary>
 <p><b>${phases[i]}.</b> ${task}</p>
 <nav class="fm-chapters" aria-label="Week ${1+(w-1)%12} Bible reading">${portion.map(([id,c])=>link('/bible/'+id+'/'+c,label(id,c))).join(' ')}</nav>
 <label><input type="checkbox" data-read="w${w}"> I completed this week’s reading and study.</label></details>`;
}
function termPage(y,t){
 const term=years[y-1].terms[t-1],idx=(y-1)*3+t,p=term.paper;
 return `<p class="eyebrow">Year ${y} &nbsp; · &nbsp; Term ${t} &nbsp; · &nbsp; ${esc(term.department)}</p>
 <h1>${esc(term.title)}</h1><p class="lead">${esc(term.aim)}</p>
 <p class="small">Open each week for your Bible chapters and assignment. Keep the two shorter passages in view as you read. ${link('#paper','Go to the department check')}</p>
 ${term.units.map((u,i)=>{
  const n=(idx-1)*3+i+1;
  return `<section class="fm-unit" id="unit-${n}"><p class="eyebrow">Weeks ${i*4+1}–${i*4+4}</p>
  <h2>${esc(u.title)}</h2><p>${u.read.map(citation).join(' &nbsp; · &nbsp; ')}</p>
  <p>Compare the two passages in context. Decide what the evidence establishes and which questions remain.</p>
  ${[0,1,2,3].map(k=>week((n-1)*4+k+1,u,k)).join('')}
  ${writing('u'+n,'Written exercise '+(i+1),u.task,['I answered the question in my own words.','I cited both assigned passages in context.','I checked my conclusion against the KJV.'])}</section>`
 }).join('')}
 <section id="paper"><h2>Department check</h2><p>Use your KJV and study notes. Answer at least 9 of 10 correctly. All writing exercises are optional.</p>
 <div class="actions"><a class="primary" href="/curriculum/study/dept-${idx}">Study the evidence</a><a data-ia-link="dept-${idx}" href="/curriculum/check/dept-${idx}">Take examination</a><span data-ia-result="dept-${idx}"></span></div>${writing('p'+idx,p.title,p.task,p.criteria)}</section>
 <div class="actions">${t<3?link(route(y,t+1),'Continue to Term '+(t+1)):link(route(y),'Year overview')} ${examLink(y)}</div>`;
}
function transcript(){
 return `<p class="eyebrow">Academy &nbsp; · &nbsp; Private study</p><h1>My four-year record</h1>
 <p>Mark the 144 weeks as you read. Score at least 90% on each open-book annual examination and the comprehensive examination. All written practice is optional. Previous scores remain visible under the new standard. Study in any order. You can advance at your own pace.</p>
 <p id="fm-standing" role="status"></p>
 ${years.map((year,i)=>`<section class="fm-term"><h2>${link(route(i+1),'Year '+(i+1)+' · '+year.title)}</h2>
 <p data-standing="${i+1}"></p><ul>${year.terms.map((t,j)=>`<li>${link(route(i+1,j+1),t.department)} <span data-term="${i*3+j+1}"></span></li>`).join('')}</ul>
 <p>${link(route(i+1)+'#project','Optional project')} <span data-mark="y${i+1}" hidden>Reviewed</span></p>
 <p>${examLink(i+1)} <span data-score="${i+1}">No attempt yet</span></p></section>`).join('')}
 <h2>Final review</h2><p><a href="/curriculum/level/1">Complete the department and case exams</a> · <a href="/curriculum/awards">Diploma requirements</a></p><p>${examLink(5)} <span data-score="5">No attempt yet</span></p>
 <p class="small">This is an unofficial record of independent study. Written work is self-reviewed. Exam scores reflect responses to objective questions. Veymont grants no academic credit or degree.</p>
 <div class="actions"><button type="button" id="fm-print">Print record</button><a href="/notebook#backup">Back up my notebook</a></div>
 <details class="fm-delete"><summary>Clear this program</summary><p>This removes your four-year drafts, marks, saved exam responses and scores from this browser. Save a notebook backup first. Your other courses stay intact.</p><button type="button" id="fm-clear">Clear four-year work</button></details>`;
}

// Select four items per term on an annual paper and two from every term on
// the comprehensive paper. Rotating forms draw from both halves of each unit.
function questions(y,form){
 if(extended(form))return annualItems(y,form,studies,years);
 const list=[];
 for(const [i,year] of papers.entries()){
  if(y!==5&&y!==i+1)continue;
  year.forEach((term,j)=>{
   const skip=(i+j+form)%3;
   term.forEach((q,n)=>{
    const u=Math.floor(n/2);
    if(y===5?(u+skip)%3!==2&&n%2===(form+j+u)%2:u===skip||n%2===(form+j+u)%2){
     const shift=(form+i*2+j+n)%4;
     list.push({...q,prompt:q.ask,study:'dept-'+(i*3+j+1),title:years[i].terms[j].units[u].title,choices:q.choices.slice(shift).concat(q.choices.slice(0,shift)),answer:(q.answer+4-shift)%4,
      unit:route(i+1,j+1)+'#unit-'+(i*9+j*3+u+1)});
    }
   });
  });
 }
 return list;
}
export function grade(input){
 if(input&&Object.hasOwn(input,'study'))return gradeStudy(input);
 const {year,form,answers}=input||{};
 if(!Number.isInteger(year)||year<1||year>5||!Number.isInteger(form)||form<0||(form>5&&!extended(form))||!Array.isArray(answers))return null;
 const items=questions(year,form);
 if(answers.length!==items.length||items.some((q,i)=>!Number.isInteger(answers[i])||answers[i]<0||answers[i]>=q.choices.length))return null;
 const review=items.map((q,i)=>({...feedback(q,answers[i]),ref:ref(q.read)}));
 const score=review.filter(q=>q.ok).length;
 return {review,score,total:review.length,passed:score*10>=review.length*9};
}
function examination(y,form){
 const items=questions(y,form);
 return `<p class="eyebrow">${y===5?'All four years':'Year '+y} &nbsp; · &nbsp; ${extended(form)?'Open book':'Paper '+(form+1)}</p>
 <h1>${y===5?'Comprehensive examination':esc(years[y-1].title)}</h1>
 <p>Choose one answer to each question. You need ${Math.ceil(items.length*.9)} of ${items.length} to pass (90% minimum). This exam is open-book and untimed. Retake it as often as needed. A new paper draws from each department and shuffles the choices. Your choices are saved here as you go. Only the paper number and choices go to the school for marking.</p>
 <div class="ia-tools"><a href="/bible" target="_blank" rel="noopener">Open KJV</a><a href="${y===5?root:route(y)}" target="_blank" rel="noopener">Consult lessons</a><button type="button" class="text-button" id="fm-restart">Start over</button></div>
 <form id="fm-exam" data-year="${y}" data-form="${form}" autocomplete="off">
 <p id="fm-count" aria-live="polite"></p>
 ${items.map((q,n)=>`<fieldset><legend><b>${n+1}.</b> ${esc(q.prompt)}</legend>
 ${q.source?`<a class="ia-study-link" href="${esc(q.source.url)}" target="_blank" rel="noopener">${esc(q.source.text)} · Open passage</a>`:q.practice?`<a class="ia-study-link" href="${esc(q.practice)}" target="_blank" rel="noopener">${esc(q.title)} · Study notes</a>`:''}
 ${q.choices.map((a,i)=>`<label><input type="radio" name="q${n}" value="${i}" required> <span>${esc(a)}</span></label>`).join('')}
 <div class="fm-feedback" hidden></div></fieldset>`).join('')}
 <button type="submit" class="primary">Mark examination</button></form>
 <section id="fm-result" hidden tabindex="-1" aria-live="polite"></section>`;
}
export function curriculum(path,url){
 const independent=independentPage(path,url);if(independent)return independent;
 if(path!==root&&!/^\/curriculum\/(?:[1-4](?:\/(?:[1-3]|exam))?|final|record)$/.test(path))return null;
 const [, ,id,part]=path.split('/'),y=id==='final'?5:Number(id),t=Number(part);
 const year=years[y-1],term=year?.terms[t-1];
 let body,title,description;
 if(!id){
  title='Independent Bible studies';description='Three free KJV diplomas, from the four-year curriculum to independent biblical research.';body=programme();
 }else if(id==='record'){
  title='My four-year record';description='Private progress through the four-year course of study.';body=transcript();
 }else if(id==='final'||part==='exam'){
  title=y===5?'Comprehensive examination':'Year '+y+' examination';
  description='Review this examination with passage references and feedback for each question.';
  const form=url.searchParams.get('form');
  body=examination(y,paperNumber(form,5));
 }else if(term){
  title=term.title+' · Year '+y+', term '+t;description=term.aim;body=termPage(y,t);
 }else{
  title='Year '+y+' · '+year.title;description=year.aim;body=yearPage(y);
 }
 const nav=`<nav class="crumb fm-nav" aria-label="Four-year study">${link('/courses','Academy')+link(root+'/awards','My diplomas')}${id?link(root,'Curriculum'):''}${part?link(route(y),'Year '+y):''}${id&&id!=='record'?record:''}</nav>`;
 return {title,description,section:'Courses',cls:'narrow four-year',body:`<article id="four-year">
 ${nav}${body}
 <p class="small fm-privacy">On the hosted school, ${link('/my-study','My Study')} offers optional diploma progress sync. Unfinished answers and writing stay in this browser. Keep a ${link('/notebook#backup','private notebook backup')} for your work.</p>
 <p role="status" id="fm-status" class="small"></p><noscript>Read the syllabus freely. Enable JavaScript to record your progress and mark an examination.</noscript>
 </article>`};
}
export function termPack(y,t){
 const term=years[y-1].terms[t-1];
 return {title:'Year '+y+' · '+term.title,sections:[{title:term.department,lines:[term.aim]},
 ...term.units.map((u,i)=>({title:u.title,lines:[u.read.map(r=>ref(r).text).join(' · '),'Optional practice · '+u.task,'Study alongside '+u.studyTitle+'.',
 ...[1,2,3,4].map(k=>'Week '+(i*4+k)+' · '+weekly((y-1)*36+(t-1)*12+i*4+k).map(c=>label(...c)).join(', '))]})),
 {title:'Optional practice · '+term.paper.title,lines:[term.paper.task,...term.paper.criteria]}]};
}
