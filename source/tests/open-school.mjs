import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {school} from '../.sites-runtime/school/pages.mjs';
import {courses,books,tracks,passes,milestones} from '../.sites-runtime/school/data.mjs';
import desk from '../.sites-runtime/school/desk.mjs';
const origin='https://veymont.io';
let cookie='';
function asset(p){return JSON.parse(readFileSync('public'+p,'utf8'))}
async function request(path,body=null,country='US'){
 const r=new Request(origin+path,{method:body?'POST':'GET',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 r.cf={country};
 return school(r,asset)
}
async function page(path){
 const r=await request(path);assert.equal(r.status,200,path);
 assert.match(r.headers.get('cache-control'),/no-store/);
 const html=await r.text();
 assert.doesNotMatch(html,/donat|buymeacoffee|bryforge|chase bryan|nightwarelabz|freecomputation|[→↗←▸▶›»]|"correct":/i);
 return html
}
for(const path of ['/','/courses','/notebook','/bible','/library','/about','/help'])await page(path);
assert.equal((await request('/support')).status,302);
assert.equal(await request('/library?catalogue=1'),null);
assert.equal(await request('/study?archive=1'),null);
assert.doesNotMatch(await (await request('/bible/luke/10',null,'GB')).text(),/Jericho/);

const lessons=courses.flatMap(c=>c.lessons);
assert.equal(lessons.length,36);
const initial=await page('/seminars');
assert.doesNotMatch(initial,/locked|after course|opens the next/i);
assert.doesNotMatch(await page('/help'),/before opening the next course/i);
for(const [i,l] of lessons.entries()){
 const n=i+1;
 assert.ok(initial.includes('<li><a href="/lesson/'+n+'">'), 'seminar link '+n);
 const html=await page('/lesson/'+n);
 assert.match(html,/<form id="check"\s*>/);
 assert.equal((html.match(/<sup>/g)||[]).length,l.passage.length);
}
for(const body of [{lesson:0,choice:0},{lesson:37,choice:1},{lesson:36,choice:3},{lesson:'4',choice:2}]){
 assert.equal((await request('/school/check',body)).status,400);
}
for(const pass of ['unknown','x001',null,passes[0]+'bad']){
 assert.equal((await request('/school/restore',{pass})).status,400);
}

// Check lessons in an order a visitor might choose, saving across seminars.
const finished=new Set();
async function study(n){
 const l=lessons[n-1];
 const wrong=await request('/school/check',{lesson:n,choice:(l.correct+1)%3});
 assert.equal(wrong.headers.get('Set-Cookie'),null);
 assert.deepEqual(await wrong.json(),{ok:false});
 const res=await request('/school/check',{lesson:n,choice:l.correct});
 assert.equal(res.status,200);
 const mark=await res.json();
 finished.add(n);
 assert.equal(mark.done,finished.size);
 assert.equal(mark.why,l.why);
 cookie=res.headers.get('Set-Cookie').split(';')[0];
 assert.equal(cookie,'vm_place='+mark.pass);
 assert.match(await page('/lesson/'+n),/<form id="check" hidden>/);
 return mark;
}
async function restore(record){
 cookie='';
 const res=await request('/school/restore',record);
 assert.equal(res.status,200);
 const data=await res.json();
 cookie=res.headers.get('Set-Cookie').split(';')[0];
 assert.equal(cookie,'vm_place='+(record.pass||'none'));
 return data.done
}
const lastFirst=await study(36);
assert.equal(lastFirst.done,1);
assert.equal((await study(36)).pass,lastFirst.pass,'repeating a lesson leaves progress unchanged');
assert.match(await page('/lesson/36'),/href="\/lesson\/34"/);
assert.match(await page('/lesson/1'),/<form id="check"\s*>/);
const two=await study(2);
assert.equal((await request('/school/restore',{pass:two.pass,done:3})).status,400);
assert.equal(await restore({pass:two.pass,done:2}),2);
assert.match(await page('/lesson/2'),/<form id="check" hidden>/);
assert.match(await page('/lesson/36'),/<form id="check" hidden>/);
assert.match(await page('/lesson/35'),/<form id="check"\s*>/);
cookie='vm_books='+milestones[6]+'; '+cookie;
const notebook=await page('/notebook');
assert.match(notebook,/data-progress="7"/);
assert.match(notebook,/data-done="2"/);
assert.match(notebook,/id="my-seminars"[\s\S]*?href="\/lesson\/1"/);
await study(34);
await study(35);
const partial=await page('/seminars');
assert.ok(partial.includes('4 of 36 lessons complete'));
assert.match(partial.match(/id="course-12"[\s\S]*?<\/article>/)[0],/Complete<\/span><\/article>/);
assert.doesNotMatch(partial.match(/id="course-1"[\s\S]*?<\/article>/)[0],/Complete<\/span><\/article>/);
await study(1);
assert.match(await page('/notebook'),/id="my-seminars"[\s\S]*?href="\/lesson\/3"/);
let last;
for(let n=3;n<=33;n++)last=await study(n);
assert.equal(last.done,36);
assert.match(await page('/seminars'),/Review my work/);
assert.match(await page('/lesson/33'),/All seminars complete/);
assert.equal(await restore({pass:last.pass}),36);
assert.match(await page('/notebook'),/Seminars complete/);

// Old sequential notebooks still resume, and gaps can be added to them.
assert.equal(await restore({pass:passes[2],done:3}),3);
assert.match(await page('/lesson/3'),/<form id="check" hidden>/);
assert.match(await page('/lesson/4'),/<form id="check"\s*>/);
finished.clear();
for(const n of [1,2,3])finished.add(n);
await study(8);
assert.match(await page('/lesson/4'),/<form id="check"\s*>/);
assert.equal(await restore({pass:'',done:0}),0);
assert.match(await page('/seminars'),/0 of 36 lessons complete/);
for(const b of books){
 await page('/bible/'+b.id);await page('/bible/'+b.id+'/'+b.chapters);
 assert.ok(tracks.some(t=>t.book===b.id),b.id)
}
const deskPage=await (await desk.fetch(new Request(origin+'/desk-tools'))).text();
assert.ok(deskPage.includes('id="all-desk"')&&deskPage.includes("$('all-desk').onclick"));
assert.doesNotMatch(deskPage,/donat|[→↗←▸▶›»]/i);
const script=deskPage.match(/<script>([\s\S]+?)<\/script>/)[1];
new Function(script);
console.log('Verified open seminar lessons, independent checks, restoration, KJV books, regional rules and Scripture Desk.');

