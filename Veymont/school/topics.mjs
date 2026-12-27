import {citationText} from './margins.mjs';
import {themes,books} from '../.local/data.mjs';
import {words} from './reading.mjs';
import {watchBeside} from './media.mjs';

const safe=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const route=t=>'/topics/'+t.slug;
const render=(title,body,cls='narrow prose')=>({title,body,cls,section:'Courses'});
const link=(url,t)=>`<a href="${url}">${safe(t)}</a>`;
const trail='<a href="/courses">Courses</a> &nbsp; / &nbsp; <a href="/topics">Topical courses</a>';
function reference(key){
 const [id,c,vs]=key.split('/'),[a,b=a]=vs.split('-').map(Number);
 const name=id==='psalms'?'Psalm':books.find(x=>x.id===id).name;
 return {id,c,a,b,ref:name+' '+c+':'+vs.replace('-','–'),url:'/bible/'+id+'/'+c+'#v'+a};
}
function studyGroup(t,lesson,k){
 const seminar=lesson.seminar;
 if(!seminar)return '';
 const {method,example,objection,review,sources=[]}=seminar;
 const earlier=k==='4'?`<details class="review-notes" data-review="topic-${t.slug}-">
 <summary>Bring your first three lessons together</summary><p>Compare your earlier conclusions with today’s evidence. You can return to any reading, even if you haven’t written a note.</p>
 ${t.lessons.slice(0,3).map((l,i)=>`<article><h3>${link(route(t)+'/'+(i+1),l.title)}</h3>
 <div id="answer-${i+1}"><p>Open the lesson to review the question.</p></div></article>`).join('')}</details>`:'';
 const sourcesHTML=sources.length?`<section class="topic-sources"><h3>Read the sources</h3><ul>${sources.map(([name,url,guide])=>{
  const address=new URL(url);
  const href=address.origin==='https://veymont.io'?address.pathname+address.hash:url;
  return `<li><a href="${safe(href)}" rel="noreferrer">${safe(name)}</a><p>${citationText(guide)}</p></li>`;
 }).join('')}</ul></section>`:'';
 return `<section class="topic-practice"><h2>Try the method</h2><p>${citationText(method)}</p>
 ${sourcesHTML}
 <details><summary>Consider an objection</summary><p>${citationText(objection)}</p></details>
 <details><summary>Read a worked example</summary><p>${citationText(example)}</p></details>
 ${earlier}<p class="topic-review"><strong>Check your reading</strong> &nbsp; ${citationText(review)}</p></section>`;
}
function listCourses(courses){
 return `<div class="theme-list">${courses.map((t,i)=>`<article><p class="eyebrow">${t.subject?safe(t.subject):'Course '+String(i+1).padStart(2,'0')}</p><h2>${link(route(t),t.title)}</h2><p>${safe(t.lead)}</p>${link(route(t),'View four lessons')}</article>`).join('')}</div>`;
}
function outline(t){
 return `<p class="crumb">${trail}</p>${t.subject?`<p class="eyebrow">${link('/courses#subject-'+t.slug,t.subject)}</p>`:''}<h1>${safe(t.title)}</h1>
 <p class="lead">${safe(t.lead)}</p>
 <p>Plan four sittings. Read both passages before looking at the commentary. Keep a verse beside each conclusion so that you can check your reasoning in the final lesson.</p>
 ${t.subject?'<p>Try each method before opening the example. The fourth lesson brings your notes back to the page. You may also work on paper.</p>':''}
 <div id="topic-outline" data-topic="${t.slug}">${t.lessons.map((l,i)=>`<a class="screen-row" href="${route(t)}/${i+1}"><span>${i+1}. ${safe(l.title)}<small>${l.refs.map(r=>reference(r).ref).join(' &nbsp; · &nbsp; ')}</small></span><span id="topic-mark-${i+1}"></span></a>`).join('')}</div>
 <div class="actions"><a class="primary" id="topic-next" href="${route(t)}/1">Begin the course</a><a href="/notebook">Review my notes</a></div>`;
}
export async function topics(path,writing,asset,gb){
 if(path==='/topics')return render('Topical courses',`<p class="crumb"><a href="/courses">Courses</a></p><p class="eyebrow">Independent studies</p><h1>Topical courses</h1>
 <p class="lead">Choose a question to pursue through Scripture. Each course brings eight readings together in four lessons. You may begin anywhere and keep your place in the <a href="/courses">book courses</a>.</p>
 <nav class="actions" aria-label="Choose a course list"><a href="#themes">Bible themes</a><a href="#subjects">Theology and ministry</a><a href="/topics/homiletics">Prepare a sermon</a></nav>
 <h2 class="part" id="themes">Bible themes</h2>${listCourses(themes.filter(t=>!t.subject))}
 <h2 class="part" id="subjects">Theology and ministry</h2><p>Try one of the eleven subjects below. Each lesson includes a method to practise, an objection to weigh and a worked example. For a shorter start, try the <a href="/courses#subjects">subject introductions</a>.</p>
 ${listCourses(themes.filter(t=>t.subject))}`,'medium');
 const [, ,slug,k,...extra]=path.split('/'),t=themes.find(x=>x.slug===slug);
 if(!t||extra.length||k!==undefined&&!/^[1-4]$/.test(k))return null;
 if(!k)return render(t.title,outline(t));
 const lesson=t.lessons[+k-1],refs=lesson.refs.map(reference),next=t.lessons[+k];
 const readings=await Promise.all(refs.map(async({id,c,a,b,url,ref})=>{
  const verses=gb?[]:(await asset('/scripture/'+id+'.json'))[+c-1].slice(a-1,b);
  return `<section class="topic-note"><h2>${link(url,ref)}</h2><div class="verses">${verses.map((s,i)=>`<p><sup>${a+i}</sup>${words(id,c,a+i,s)}</p>`).join('')}</div></section>`;
 }));
 const clips=[...new Set(refs.map(r=>watchBeside(r.id+'/'+r.c)))].join('');
 return render(lesson.title,`<p class="crumb">${trail} &nbsp; / &nbsp; ${link(route(t),t.title)}</p>
 <p class="eyebrow">Lesson ${k} of 4 &nbsp; · &nbsp; King James Version</p><h1>${safe(lesson.title)}</h1>
 ${gb?'<p>Use your own Bible for the following readings.</p>':''}${readings.join('')}
 <section class="topic-text"><h2>Read closely</h2>${lesson.text.split('\n').filter(Boolean).map(s=>'<p>'+citationText(s)+'</p>').join('')}</section>
 ${studyGroup(t,lesson,k)}
 ${clips?'<div class="actions">'+clips+'</div>':''}
 ${writing('topic-'+slug+'-'+k,t.title+' · '+k+'. '+lesson.title,lesson.prompt,0)}
 <div class="actions"><a class="primary" href="${next?route(t)+'/'+(+k+1):'/notebook'}">${next?'Next lesson · '+safe(next.title):'Review my work'}</a>
 ${t.subject&&!next?link('/notebook#collection','Make a study collection')+link('/topics#subjects','Choose another subject'):''}
 ${+k>1?link(route(t)+'/'+(+k-1),'Previous lesson'):''}${link(route(t),'Course outline')}</div></section>`);
}
