// Run after the Next/OpenNext build, Wrangler dry run, and scripts/stage-sites.mjs.
// Exercises the packaged Worker with real D1, ASSETS, and native session parsing.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash,createHmac,scryptSync} from 'node:crypto';
const require=createRequire(import.meta.url);
const testPassword='Disposable runtime password 284!',salt=Buffer.alloc(16,7),passwordHash='scrypt-v1$'+salt.toString('hex')+'$'+scryptSync(testPassword,salt,32,{N:16384,r:8,p:5,maxmem:32*1024*1024}).toString('hex');
function otp(secret,step=Math.floor(Date.now()/30000)){let bits=0,value=0;const bytes=[];for(const char of secret){value=(value<<5)|'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(char);bits+=5;if(bits>=8){bytes.push((value>>>(bits-8))&255);bits-=8;}}const count=Buffer.alloc(8);count.writeBigUInt64BE(BigInt(step));const h=createHmac('sha1',Buffer.from(bytes)).update(count).digest(),o=h.at(-1)&15;return String((h.readUInt32BE(o)&0x7fffffff)%1000000).padStart(6,'0');}
const {Miniflare,convertV4MiniflareOptions}=await import(pathToFileURL(require.resolve('miniflare',{paths:[require.resolve('wrangler')]})).href);
const mf=new Miniflare(convertV4MiniflareOptions({name:'veymont-runtime-check',modules:['index.js','worker.js','rights-policy.mjs','pages.mjs','guided.mjs','study.mjs','record.mjs','crawl.mjs','discovery.mjs','sermons.mjs','data.mjs','desk.mjs','path.mjs','media.mjs','reading.mjs','topics.mjs','stream.mjs','margins.mjs','close.mjs','progress.mjs'].map(file=>({type:'ESModule',path:resolve('dist/server/'+file)})),modulesRoot:resolve('dist/server'),compatibilityDate:'2026-09-11',compatibilityFlags:['nodejs_compat'],assets:{directory:resolve('dist/client'),binding:'ASSETS',run_worker_first:true,routerConfig:{has_user_worker:true}},d1Databases:['SCHOOL_DB'],r2Buckets:['RESEARCH_FILES'],serviceBindings:{WORKER_SELF_REFERENCE:'veymont-runtime-check'},bindings:{VEYMONT_ENV:'test',VEYMONT_STAFF_MFA_KEY:'1'.repeat(64),VEYMONT_OWNER_GRANT:JSON.stringify({id:'runtime-owner-addition',userId:'runtime-added-owner',createdAt:1789375112824})},logRequests:false}));
try{
 const db=await mf.getD1Database('SCHOOL_DB');
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){const sql=readFileSync('drizzle/'+file,'utf8').replace(/^--.*$/gm,'');for(const statement of sql.split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(statement).run();}
 const token='a'.repeat(64),now=Date.now();
 await db.prepare('INSERT INTO school_accounts(user_id,username,display_name,password_hash,recovery_hash,created_at) VALUES (?,?,?,?,?,?)').bind('runtime-student','runtime-student','Runtime Student','unused','unused',now).run();
 await db.prepare('INSERT INTO school_sessions(token_hash,user_id,credential_version,expires_at) VALUES (?,?,1,?)').bind(createHash('sha256').update(token).digest('hex'),'runtime-student',now+3600000).run();
 const runtimeURL=new URL(await mf.ready);runtimeURL.hostname='localhost';const origin=runtimeURL.origin,cookie=`__Host-veymont_session=${token}`;
 for(const [path,expected] of [['/research/milestones','A paper when the study calls for one'],['/lounge','Company along the way'],['/study/first-principles/the-word-of-god','Pause and examine']]){const r=await mf.dispatchFetch(origin+path);const html=await r.text();assert.equal(r.status,200,path+": "+html.slice(0,1800));assert.ok(html.includes(expected),path);assert.match(r.headers.get('cache-control')||'',/no-store/);}
 for(const path of ['/sign-in','/join','/recover']){const html=await(await mf.dispatchFetch(origin+path)).text();const form=html.match(/<form[^>]*class="paper-form account-form"[^>]*>/)?.[0];assert.ok(form,path);assert.match(form,/method="post"/);assert.match(form,/action="\/api\/account"/);assert.ok(html.includes('Preparing sign-in'),'Submission waits for hydration');}
 const bank=await (await mf.dispatchFetch(origin+'/api/school?kind=lab&course=first-principles&lesson=the-word-of-god')).json();assert.equal(bank.questions.length,5);assert.ok(bank.questions.every(q=>!('answer'in q)));
 const text=JSON.parse(readFileSync('public/scripture/genesis.json','utf8'));const headings=['Thesis','Method','Textual evidence','Counterargument','Response','Limits','Conclusion'];
 const payload={action:'paper',id:crypto.randomUUID(),course:'genesis',milestoneId:'independent',title:'Runtime fixture awaiting substantive review',abstract:'This runtime fixture verifies that the packaged application can read the canonical asset binding and preserve a native student submission privately. It does not assert that automated checks establish any substantive theological conclusion.',body:headings.map(h=>h+'\n\n'+('A runtime test fixture requires independent substantive review and is never evidence of the quality or correctness of an argument. '.repeat(20))).join('\n\n'),evidence:Array.from({length:6},(_,i)=>({reference:`Genesis 1:${i+1}`,quotation:text[0][i],explanation:'This is an integration test of the canonical evidence ledger and the actual runtime binding. Mechanical length and exact quotations alone do not establish a sound argument or sufficient scholarly reasoning.'})),submit:true,consent:true};
 const send=async(path,data,session=cookie,requestOrigin=origin)=>mf.dispatchFetch(origin+path,{method:'POST',headers:{Cookie:session,Origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify(data)});
 const submitted=await send('/api/school',payload),result=await submitted.json();assert.equal(submitted.status,200,JSON.stringify(result));assert.equal(result.status,'queued',JSON.stringify(result));
 const anonymous=await mf.dispatchFetch(origin+'/api/school?kind=paper&id='+payload.id);assert.equal(anonymous.status,404);
 const posted=await send('/api/lounge',{action:'message',room:'common-room',body:'A runtime message awaiting moderation.'});assert.equal(posted.status,200);assert.equal((await posted.json()).status,'queued');
 assert.equal((await mf.dispatchFetch(origin+'/api/lounge?room=common-room')).status,401);
 const desk=await send('/api/review',{action:'release',reason:'A student must not be able to release an approved paper.'});assert.equal(desk.status,403);

 // Administration is attached to stored roles, never a name or a client flag.
 const getAs=(path,session=cookie)=>mf.dispatchFetch(origin+path,{headers:{Cookie:session}});
 assert.equal((await mf.dispatchFetch(origin+'/api/review/lounge')).status,401);
 assert.equal((await getAs('/api/review/lounge')).status,403);
 const studentAccount=await (await getAs('/my-account')).text();
 assert.ok(!studentAccount.includes('id="account-administration-heading"'));
 const denied=await (await getAs('/administration')).text();assert.ok(denied.includes('Administration access required.'));
 assert.ok(!(await (await getAs('/api/lounge?room=common-room')).json()).canModerate);
 async function privilegedAccount(id,byte,role){
  const value=byte.repeat(64);
  await db.prepare('INSERT INTO school_accounts(user_id,username,display_name,password_hash,recovery_hash,created_at) VALUES (?,?,?,?,?,?)').bind(id,id,id,passwordHash,'unused',now).run();
  await db.prepare('INSERT INTO school_sessions(token_hash,user_id,credential_version,expires_at) VALUES (?,?,1,?)').bind(createHash('sha256').update(value).digest('hex'),id,now+3600000).run();
  await db.prepare('INSERT INTO school_reviewers(user_id,role,created_at) VALUES (?,?,?)').bind(id,role,now).run();
  const session=`__Host-veymont_session=${value}`;
  assert.equal((await getAs('/api/review',session)).status,403,'Password-only staff cannot enter review');
  const started=await send('/api/account/security',{action:'enroll',password:testPassword},session),setup=await started.json();assert.equal(started.status,200,JSON.stringify(setup));assert.match(setup.secret,/^[A-Z2-7]{32}$/);
  const code=otp(setup.secret),confirmed=await send('/api/account/security',{action:'confirm',password:testPassword,code},session),factor=await confirmed.json();assert.equal(confirmed.status,200,JSON.stringify(factor));assert.match(factor.recoveryCode,/^[a-f0-9]{64}$/);
  assert.equal((await send('/api/account/security',{action:'verify',password:testPassword,code},session)).status,401,'OTP replay');
  const stored=await db.prepare('SELECT secret FROM school_staff_factors WHERE user_id=?').bind(id).first();assert.notEqual(stored.secret,setup.secret);
  return session;
 }
 const owner=await privilegedAccount('runtime-owner','b','owner');
 const reviewer=await privilegedAccount('runtime-reviewer','c','reviewer');
 // Exercise the new research surface using the deployed Worker shape and actual bindings.
 for(const path of ['/', '/research','/scripture/index','/scripture/john/3/16','/search?q=grace+NEAR%2F5+faith','/concordance','/cross-references?q=KJV.43.003.016','/dictionary','/encyclopedia','/atlas','/museum','/museum/compare','/language','/language/G26','/library','/collections','/lectures','/directory','/journal','/errata','/societies','/standards','/developers','/desk']){const r=await mf.dispatchFetch(origin+path);const html=await r.text();assert.equal(r.status,200,path+': '+html.slice(0,1000));assert.ok(html.includes('<h1'),path);assert.match(r.headers.get('cache-control')||'',/no-store/);}
 for(const path of ['/scripture/john/3/99','/language/G99999','/resources/work/missing'])assert.equal((await mf.dispatchFetch(origin+path)).status,404,path);
 const call=async path=>{const r=await mf.dispatchFetch(origin+path);const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data;};
 assert.equal((await call('/api/v1/verses/KJV.43.003.016')).items[0].reference,'John 3:16');
 assert.ok((await call('/api/v1/search?q=grace+NEAR%2F5+faith')).items.some(v=>v.reference==='Ephesians 2:8'));
 assert.equal((await call('/api/v1/lexicon/G26')).entry.lemma,'ἀγάπη');
 assert.equal((await call('/api/v1/cross-references/KJV.43.003.016?limit=10')).items.length,10);
 assert.ok((await call('/api/v1/graph/KJV.43.003.016')).edges.some(e=>e.to==='person:nicodemus'&&e.relation==='chapter context'));
 assert.equal((await call('/research/corpus-manifest.json')).verses,31102);
 const referenceAsset=await mf.dispatchFetch(origin+'/research/STRONGS-SOURCE.md');assert.equal(referenceAsset.status,200);assert.match(await referenceAsset.text(),/CC-BY-SA/);
 // Actual request metadata, source readers, permanent anchors, and their APIs.
 const readJSON=path=>JSON.parse(readFileSync('public/research/'+path,'utf8'));
 const sourceBook=readJSON('library/catalogue.json')[0],sourceText=readJSON('library/'+sourceBook.id+'.json');
 const sourceEntity=readJSON('entities/catalogue.json').find(e=>e.kind==='person');
 const recording=readJSON('audio/readings.json')[0],historicalWord=readJSON('dictionary/historical-index.json')[0];
 const countryFetch=(path,country,headers={})=>mf.dispatchFetch(origin+path,{cf:{country},headers});
 for(const path of ['/morphology?q=John+3%3A16','/morphology?lemma=G26','/atlas/a15257a','/atlas/chronology',sourceEntity.url,sourceBook.url,'/collections/kjv-1611?leaf=78','/museum/compare','/museum/verified-comparison','/dictionary/grammar','/dictionary/historical','/dictionary/historical/'+historicalWord.id,recording.url]){
  const r=await countryFetch(path,'US'),html=await r.text();assert.equal(r.status,200,path+': '+html.slice(0,1200));assert.ok(html.includes('<h1'),path);assert.match(r.headers.get('cache-control')||'',/no-store/);
 }
 for(const file of ['anna.jpg','jerome.jpg']){
  const r=await countryFetch('/'+file,'US');
  assert.equal(r.status,200);
  assert.match(r.headers.get('Content-Type'),/image\/jpeg/);
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()),new Uint8Array(readFileSync('public/'+file)));
 }
 const homepage=await (await countryFetch('/','US')).text();assert.match(homepage,/jerusalem\.jpg/);assert.match(homepage,/Genesis/);assert.doesNotMatch(homepage,/donat|buymeacoffee|[→←▶↗]/i);
 for(const path of ['/guided','/guided/plan','/guided/plan/1','/guided/plan/1189','/guided/1','/guided/30','/my-study','/my-stats','/close-reading','/close-reading/genesis','/close-reading/genesis/50/3','/close-reading/genesis/50/4','/close-reading/exodus','/close-reading/exodus/9/2','/close-reading/exodus/40/4','/sermons','/close-reading/leviticus','/close-reading/leviticus/16/1','/close-reading/leviticus/27/4','/close-reading/numbers','/close-reading/numbers/1/1','/close-reading/numbers/36/4','/close-reading/deuteronomy','/close-reading/deuteronomy/1/1','/close-reading/deuteronomy/34/4','/close-reading/joshua','/close-reading/joshua/1/1','/close-reading/joshua/24/4','/close-reading/judges','/close-reading/judges/1/1','/close-reading/judges/21/4','/close-reading/ruth','/close-reading/ruth/1/1','/close-reading/ruth/4/4','/close-reading/1-samuel','/close-reading/1-samuel/1/1','/close-reading/1-samuel/31/4','/close-reading/2-samuel','/close-reading/2-samuel/1/1','/close-reading/2-samuel/24/4','/close-reading/1-kings','/close-reading/1-kings/1/1','/close-reading/1-kings/22/4','/close-reading/2-kings','/close-reading/2-kings/1/1','/close-reading/2-kings/25/4','/close-reading/1-chronicles','/close-reading/1-chronicles/1/1','/close-reading/1-chronicles/29/4','/close-reading/2-chronicles','/close-reading/2-chronicles/1/1','/close-reading/2-chronicles/36/4','/close-reading/ezra','/close-reading/ezra/1/1','/close-reading/ezra/10/4','/close-reading/nehemiah','/close-reading/nehemiah/1/1','/close-reading/nehemiah/13/4','/close-reading/esther','/close-reading/esther/1/1','/close-reading/esther/10/4','/close-reading/job','/close-reading/job/1/1','/close-reading/job/42/4','/close-reading/psalms','/close-reading/psalms/1/1','/close-reading/psalms/150/4','/courses/psalms/paper','/guided/41','/guided/45','/guided/46','/guided/50','/close-reading/psalms/117/3','/close-reading/psalms/119/2','/close-reading/genesis/1/1','/close-reading/proverbs','/close-reading/proverbs/1/1','/close-reading/proverbs/31/4','/courses/proverbs/paper','/close-reading/ecclesiastes','/close-reading/ecclesiastes/1/1','/close-reading/ecclesiastes/12/4','/courses/ecclesiastes/paper','/close-reading/song-of-solomon','/close-reading/song-of-solomon/1/1','/close-reading/song-of-solomon/8/4','/courses/song-of-solomon/paper','/close-reading/isaiah','/close-reading/isaiah/1/1','/close-reading/isaiah/66/4','/courses/isaiah/paper','/close-reading/jeremiah','/close-reading/jeremiah/1/1','/close-reading/jeremiah/52/4','/courses/jeremiah/paper','/close-reading/lamentations','/close-reading/lamentations/1/1','/close-reading/lamentations/5/4','/courses/lamentations/paper','/close-reading/genesis/1/4','/topics','/topics/assurance/1','/music','/watch','/watch/creation','/watch/first-blessing','/watch/live/bbcgardena','/library/pg-26709','/courses','/courses/genesis','/courses/genesis/1','/courses/revelation','/seminars','/questions','/questions/security','/lesson/1','/lesson/2','/bible','/bible/genesis/1','/bible/revelation/22','/library','/library?catalogue=1','/desk-tools','/notebook','/about','/help','/privacy','/study?archive=1','/standards','/research','/concordance','/lectures','/dictionary/historical','/my-account']){
  const resp=await countryFetch(path,'US');const content=await resp.text();assert.equal(resp.status,200,path+' '+content.slice(0,100));assert.ok(content.includes('vm-head'),path);
  assert.ok(!/donat|buymeacoffee|chase bryan|bryforge|[→←▶↗]/i.test(content),path+' unexpected copy '+content.match(/.{0,30}(donat|buymeacoffee|chase bryan|bryforge|[→←▶↗]).{0,30}/i)?.[0]);
 }
 // Exercise the same discovery paths robots will fetch on the live domain.
 const publicHost='https://veymont.io';
 const robotText=await (await countryFetch('/robots.txt','US')).text();
 assert.ok(robotText.includes('Sitemap: '+publicHost+'/sitemap.xml'));
 const readMap=async path=>{
  const resp=await countryFetch(path,'US');
  assert.equal(resp.status,200,path);
  assert.match(resp.headers.get('Content-Type'),/^application\/xml/);
  if(path==='/sitemap-school.xml')assert.match(resp.headers.get('Cache-Control'),/no-cache/);
  const xml=await resp.text();
  assert.ok(Buffer.byteLength(xml)<50*1024*1024);
  const paths=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([,href])=>{
   assert.ok(href.startsWith(publicHost+'/'),href);
   return href.slice(publicHost.length);
  });
  assert.ok(paths.length && paths.length<=50000,path);
  return paths;
 };
 const maps=await readMap('/sitemap.xml'), publicURLs=new Set();
 assert.equal(maps.length,4);
 for(const path of maps){
  assert.match(path,/^\/sitemap-[a-z]+\.xml$/);
  const links=await readMap(path);
  for(const link of links){
   assert.ok(!publicURLs.has(link),'duplicate '+link);
   assert.doesNotMatch(link, /^\/(?:sermons|notebook|my-study|my-stats|my-account|sign-in|administration|desk|school|api)(?:$|\/)|^\/close-reading\/[^/]+\/\d+\/4$|^\/courses\/[^/]+\/paper$|[?#]/);
   publicURLs.add(link);
  }
  console.log(path,links.length);
 }
 for(const path of ['/','/courses','/bible','/desk-tools','/guided/30','/language/G26','/scripture/revelation/22/21','/lesson/1','/bible/john/3','/courses/john/3','/guided/50','/guided/45','/close-reading/psalms/150/3','/close-reading/proverbs/31/3','/close-reading/ecclesiastes/12/3','/close-reading/song-of-solomon/8/3','/close-reading/isaiah/66/3','/close-reading/jeremiah/52/3','/close-reading/lamentations/5/3','/close-reading/nehemiah/13/3'])assert.ok(publicURLs.has(path),path);
 for(const path of ['/research/atlas/compact.json','/scripture/john.json','/sermons','/my-study','/my-stats','/notebook','/margin/john/3/16','/close-reading/nehemiah/13/4']){
  const resp=await countryFetch(path,'US');
  assert.match(resp.headers.get('X-Robots-Tag')||'', /noindex/,path);
  await resp.arrayBuffer();
 }
 for(const country of ['US','GB']){
  for(const role of ['group','leader']){
   const hand=await countryFetch('/teaching/isaiah/5/'+role,country);
   assert.equal(hand.status,200);
   assert.match(hand.headers.get('x-robots-tag'),/noindex/);
   assert.equal(hand.headers.get('content-disposition'),'attachment; filename="Veymont-isaiah-5-'+role+'.html"');
   const html=await hand.text();
   assert.equal(html.includes('<sup>'),country==='US');
   assert.equal(html.includes('One possible reply'),role==='leader');
   assert.doesNotMatch(html,/<script|localStorage|vm_books/);
  }
 }
 const sermonText=await mf.dispatchFetch(origin+'/sermons/text/john/3',{cf:{country:'US'}});
 assert.equal(sermonText.status,200);
 assert.match((await sermonText.json()).chapter[15][0],/^For God so loved/);
 const withheldChapter=await mf.dispatchFetch(origin+'/sermons/text/john/3',{cf:{country:'GB'}});
 assert.equal(withheldChapter.status,451);
 assert.doesNotMatch(await withheldChapter.text(),/For God so loved/);
 for(const path of ['/mark.svg','/sermons.js','/room.js','/margins.js','/folio.jpg','/books.jpg','/notebook.js','/school.css','/grain.png','/hand.woff','/letter.woff','/jerusalem.jpg','/cole-eden.jpg','/walnut.jpg','/journal.js']){
  const file=await countryFetch(path,'US');assert.equal(file.status,200,path);assert.ok((await file.arrayBuffer()).byteLength>100)
 }
 const browserFiles=new Set();
 for(const path of ['/bible/2-kings/1','/sermons','/notebook','/desk-tools','/my-study','/guided/1']){
  const html=await (await countryFetch(path,'US')).text();
  for(const [,url,base,version] of html.matchAll(/(?:src|href)="(\/([a-z]+\.(?:js|css))\?v=([a-f0-9]{16}))"/g)){
   if(browserFiles.has(base))continue;
   const response=await countryFetch(url,'US');
   assert.equal(response.status,200,url);
   const body=Buffer.from(await response.arrayBuffer());
   assert.equal(createHash('sha256').update(body).digest('hex').slice(0,16),version,url);
   browserFiles.add(base);
  }
 }
 assert.deepEqual([...browserFiles].sort(),['guided.js','journal.js','margins.js','notebook.js','record.js','room.js','school.css','sermons.js','study.js']);
 const margin=await countryFetch('/margin/john/3/16','US');
 assert.equal(margin.status,200);const companions=await margin.text();
 assert.match(companions,/Romans 5:8/);assert.match(companions,/pg-30449\?paragraph=p-00062/);
 assert.equal((await countryFetch('/margin/john/3/16','GB')).status,451);
 assert.ok(companions.includes('/morphology?q=John%203%3A16'));
 assert.ok(companions.includes('data-volume-id="pg-30449" data-paragraph="p-00062"'));
 const placeIndex=await (await countryFetch('/research/atlas/verse-map.json','US')).json();
 const atlas=await (await countryFetch('/research/atlas/compact.json','US')).json();
 assert.deepEqual(atlas.filter(p=>placeIndex['KJV.08.001.001'].includes(p.id)).map(p=>p.name),['Bethlehem 1','Moab 1']);
 const chunk='/research/library/chunks/pg-30449/';
 const record=await (await countryFetch(chunk+'index.json','US')).json(),pos=record.anchors['p-00062'];
 const page='/research/'+record.chunks[Math.floor(pos/record.pageSize)];
 assert.equal((await (await countryFetch(page,'US')).json())[pos%record.pageSize].id,'p-00062');
 assert.equal((await countryFetch(page,'CA')).status,451);
 const cutoff=await (await countryFetch('/close-reading/exodus/9/2','GB')).text();
 assert.match(cutoff,/in your own Bible/);
 assert.doesNotMatch(cutoff,/id="scripture"|id="margin"|<sup>1<\/sup>/);
 const passage=await countryFetch('/scripture/john.json','US');
 assert.equal(passage.headers.get('Access-Control-Allow-Origin'),'https://study.veymont.io');
 await passage.arrayBuffer();
 for(const [url,type] of [['/films/hands.mp4','video/mp4'],['/listen/matins.mp3','audio/mpeg']]){
  const media=await countryFetch(url,'US',{Range:'bytes=100-199'});
  assert.equal(media.status,206,url);
  assert.equal(media.headers.get('Content-Type').split(';')[0],type);
  assert.equal((await media.arrayBuffer()).byteLength,100);
 }
 const started=await send('/school/advance',{number:1,verse:28},'');
 assert.equal(started.status,200);
 const booksCookie=started.headers.get('Set-Cookie').split(';')[0];
 const nextStudy=await getAs('/courses/genesis/2',booksCookie);
 const courseHTML=await nextStudy.text();
 assert.match(courseHTML,/data-sequence="2"/);
 assert.match(courseHTML,/Matthew 19:3–9/);
 assert.match(courseHTML,/A second reading/);
 assert.match(courseHTML,/What therefore God hath joined together/);
 assert.match(await (await getAs('/courses/genesis/3',booksCookie)).text(),/id="record-study"/);
 assert.equal((await (await send('/school/advance',{number:3,verse:1},booksCookie)).json()).done,2);
 const first=await send('/school/check',{lesson:1,choice:1},'');assert.equal(first.status,200);assert.ok((await first.json()).ok);
 const second=await getAs('/lesson/2',first.headers.get('Set-Cookie').split(';')[0]);assert.ok((await second.text()).includes('id="check"'));

 assert.equal((await call('/api/v1/atlas?limit=1')).total,1192);
 assert.equal((await call('/api/v1/entities?limit=1')).total,3540);
 assert.equal((await call('/api/v1/library?limit=1')).total,216);
 assert.equal((await call('/api/v1/audio?limit=1')).total,127);
 assert.equal((await call('/api/v1/facsimiles')).items.length,3);
 assert.ok((await call('/api/v1/morphology?reference=John+3%3A16')).sources[0].tokens.length>0);
 assert.ok((await call('/api/v1/morphology?lemma=G26&limit=2')).items.every(x=>x.token.lemmas.includes('G26')));
 assert.ok((await call('/api/v1/library-citations/KJV.43.003.016')).total>0);
 for(const id of ['atlas:a15257a','entity:'+sourceEntity.id,'library:'+sourceBook.id,'facsimile:kjv-1611','audio:'+recording.id]){
  const r=await mf.dispatchFetch(origin+'/api/v1/citations?id='+id+'&format=ris');assert.equal(r.status,200,id);assert.match(await r.text(),/https:\/\/veymont.io\//);
 }
 const paragraph=sourceText.paragraphs[0];
 const cited=await mf.dispatchFetch(origin+'/api/v1/citations?id=library:'+sourceBook.id+'&anchor='+paragraph.id+'&format=ris');assert.equal(cited.status,200);assert.match(await cited.text(),new RegExp(paragraph.id));
 for(const country of ['US','GB','XX','US']){
  const textResponse=await countryFetch('/api/v1/library/'+sourceBook.id+'/text?limit=1',country,{'CF-IPCountry':'US'});
  assert.equal(textResponse.status,country==='US'?200:451,country+' text access');
  const body=await textResponse.json();if(country==='US')assert.equal(body.items[0].text,paragraph.text);else assert.ok(!('items'in body));
  const scanResponse=await countryFetch('/api/v1/facsimiles/kjv-1611/pages?limit=1',country);assert.equal(scanResponse.status,country==='US'?200:451);
  const bookHTML=await(await countryFetch(sourceBook.url,country)).text();assert.equal(bookHTML.includes('id="'+paragraph.id+'"'),country==='US',country+' source HTML');
  const audioHTML=await(await countryFetch(recording.url,country)).text();assert.equal(audioHTML.includes('<audio'),country==='US',country+' audio embedding');
 }
 for(const path of ['/research/library/'+sourceBook.id+'.json','/research/library/'+sourceBook.id+'.json.gz','/research/facsimiles/kjv-1611.json','/research/facsimiles/reviewed-genesis.json','/research/%6cibrary/'+sourceBook.id+'.json']){
  assert.equal((await countryFetch(path,'GB',{'CF-IPCountry':'US'})).status,451,path);
  assert.equal((await countryFetch(path,'XX',{'CF-IPCountry':'US'})).status,451,path);
 }
 const directBook=await countryFetch('/research/library/'+sourceBook.id+'.json','US');assert.equal(directBook.status,200);assert.equal((await directBook.json()).paragraphs[0].text,paragraph.text);
 const headBook=await mf.dispatchFetch(origin+'/research/library/'+sourceBook.id+'.json',{method:'HEAD',cf:{country:'US'}});assert.equal(headBook.status,200);assert.equal(await headBook.text(),'');
 for(const path of ['/scripture/john/3/16','/scripture/john.json','/search?q=grace','/research?q=John+3%3A16','/api/v1/verses/KJV.43.003.016','/api/v1/graph/KJV.43.003.016']){
  const r=await countryFetch(path,'GB');assert.equal(r.status,451,path);assert.match(r.headers.get('cache-control')||'',/no-store/);if(path.startsWith('/api/'))assert.match((await r.json()).error,/Crown-rights/);
 }
 for(const path of ['/','/research','/library','/research/library/catalogue.json','/research/facsimiles/catalogue.json','/api/v1/library/'+sourceBook.id])assert.equal((await countryFetch(path,'GB')).status,200,path);
 console.log('Specialist runtime passed: source readers, atlas, entities, morphology, historical dictionary, citations, audio, open school home, trusted-country gates, and no cross-country text cache leakage.');
 const note={action:'save',id:crypto.randomUUID(),version:0,kind:'note',title:'Runtime notebook',body:'PRIVATE RUNTIME OBSERVATION',target:'/scripture/john/3/16',references:['John 3:16']};
 assert.equal((await send('/api/desk',note)).status,200);assert.equal((await mf.dispatchFetch(origin+'/api/desk')).status,401);assert.ok((await(await getAs('/api/desk')).json()).items.some(i=>i.id===note.id));assert.ok(!(await(await getAs('/api/desk',owner)).json()).items.some(i=>i.id===note.id));
 assert.equal((await getAs('/api/editorial')).status,403);assert.equal((await getAs('/api/editorial',owner)).status,200);assert.equal((await getAs('/administration/research',owner)).status,200);
 const r={...await call('/api/v1/resources/doctrine:new-birth'),id:'doctrine:runtime-record',slug:'runtime-record',title:'Runtime publication fixture',related:[]};
 assert.equal((await send('/api/editorial',{action:'save',resource:r,revision:0},owner)).status,200);assert.equal((await mf.dispatchFetch(origin+'/api/v1/resources/doctrine:runtime-record')).status,404);
 const png=new Uint8Array([137,80,78,71,13,10,26,10]);const uploaded=await mf.dispatchFetch(origin+'/api/editorial/assets?record=doctrine:runtime-record&name=test.png',{method:'POST',headers:{Cookie:owner,Origin:origin,'Content-Type':'image/png'},body:png});const asset=await uploaded.json();assert.equal(uploaded.status,200,JSON.stringify(asset));
 assert.equal((await mf.dispatchFetch(origin+'/archive/'+asset.id)).status,451);assert.equal((await getAs('/archive/'+asset.id,owner)).status,200);
 r.assets=[{id:asset.id,label:'Runtime fixture'}];r.rights={status:'cleared',territories:['WORLD'],basis:'Synthetic permission for an isolated runtime test only.',sourceUrl:'https://example.test/runtime-permission'};
 assert.equal((await send('/api/editorial',{action:'save',resource:r,revision:1},owner)).status,200);
 const published=await send('/api/editorial',{action:'publish',resource:r,revision:2,attested:true,reviewNote:'Reviewed this isolated runtime fixture and its synthetic evidence solely to verify the production adapter and bindings.'},owner);assert.equal(published.status,200,await published.text());
 assert.equal((await call('/api/v1/resources/doctrine:runtime-record')).title,r.title);
 const partial=await mf.dispatchFetch(origin+'/archive/'+asset.id,{headers:{Range:'bytes=0-3'}});assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,4);
 const citation=await mf.dispatchFetch(origin+'/api/v1/citations?id=doctrine:runtime-record&revision=2&format=ris');assert.equal(citation.status,200);assert.match(await citation.text(),/revision=2/);
 const passagePost=await send('/api/lounge',{action:'message',room:'genesis',verseId:'KJV.01.001.001',body:'A verse-linked runtime question.'});assert.equal(passagePost.status,200);const passageList=await(await getAs('/api/lounge?room=genesis&verse=KJV.01.001.001')).json();assert.equal(passageList.messages[0].verse.reference,'Genesis 1:1');assert.equal((await(await getAs('/api/lounge?room=genesis&verse=KJV.01.001.001',owner)).json()).messages.length,0);
 console.log('Packaged research passed: all public sections, permanent verses, search, graph, lexical data, cross-references, static provenance, private desks, editorial snapshots, real R2 uploads, rights withholding, range playback, citations, and passage-linked moderation.');
 const ownerAccount=await (await getAs('/my-account',owner)).text();
 assert.ok(ownerAccount.includes('id="account-administration-heading"'));
 assert.ok(ownerAccount.includes('Manage appointed reviewers'));
 const reviewerAccount=await (await getAs('/my-account',reviewer)).text();
 assert.ok(reviewerAccount.includes('id="account-administration-heading"'));
 assert.ok(!reviewerAccount.includes('Manage appointed reviewers'));
 assert.equal((await getAs('/administration',owner)).status,200);
 assert.equal((await getAs('/api/review/lounge?status=invalid',owner)).status,400);
 assert.equal((await getAs('/api/review/lounge?offset=-1',owner)).status,400);
 const ownerPost=await (await send('/api/lounge',{action:'message',room:'common-room',body:'An owner can remove their own pending post.'},owner)).json();
 const removal={action:'remove',id:ownerPost.id,reason:'Removing a runtime fixture from the lounge.'};
 assert.equal((await send('/api/review/lounge',removal)).status,403);
 assert.equal((await send('/api/review/lounge',removal,owner,'https://other.example')).status,403);
 assert.equal((await send('/api/review/lounge',{...removal,reason:'short'},owner)).status,400);
 assert.equal((await send('/api/review/lounge',removal,owner)).status,200);
 const ownLounge=await (await getAs('/api/lounge?room=common-room',owner)).json();
 assert.equal(ownLounge.canModerate,true);assert.ok(!ownLounge.messages.some(m=>m.id===ownerPost.id));
 const retained=await db.prepare('SELECT status,reviewer_id,review_note FROM school_lounge_messages WHERE id=?').bind(ownerPost.id).first();
 assert.equal(retained.status,'removed');assert.equal(retained.reviewer_id,'runtime-owner');assert.equal(retained.review_note,removal.reason);
 assert.equal((await send('/api/review/lounge',removal,owner)).status,409);
 const restored=await send('/api/review/lounge',{...removal,action:'return-to-review'},owner);
 assert.equal(restored.status,200);assert.equal((await restored.json()).status,'queued');
 const studentView=await (await getAs('/api/lounge?room=common-room')).json();assert.ok(!studentView.messages.some(m=>m.id===ownerPost.id));
 const approval={action:'moderate',kind:'lounge',id:ownerPost.id,decision:'approved',note:'Examined this harmless runtime fixture in full.',readContent:true};
 assert.equal((await send('/api/review',approval,owner)).status,403);
 assert.equal((await send('/api/review',approval,reviewer)).status,200);
 assert.equal((await send('/api/review',{action:'reviewer',username:'runtime-student'},reviewer)).status,403);
 assert.equal((await send('/api/review',{action:'paper-review',id:payload.id,revision:1,decision:'approved_pending_release'},owner)).status,400);

 // Removing shared text also hides it from its author and reply previews.
 const parent=crypto.randomUUID(),reply=crypto.randomUUID();
 await db.prepare("INSERT INTO school_lounge_messages(id,user_id,author,room,body,status,created_at) VALUES (?,?,?,?,?,'approved',?)").bind(parent,'runtime-student','Runtime Student','common-room','Original text to remove.',now).run();
 await db.prepare("INSERT INTO school_lounge_messages(id,user_id,author,room,parent_id,body,status,created_at) VALUES (?,?,?,?,?,?,'approved',?)").bind(reply,'runtime-reviewer','Runtime Reviewer','common-room',parent,'The reply remains independently visible.',now+1).run();
 assert.equal((await send('/api/review/lounge',{...removal,id:parent},owner)).status,200);
 const afterRemoval=await (await getAs('/api/lounge?room=common-room')).json();
 assert.ok(!afterRemoval.messages.some(m=>m.id===parent));assert.equal(afterRemoval.messages.find(m=>m.id===reply).parent_body,null);
 const removedPosts=await (await getAs('/api/review/lounge?status=removed',owner)).json();assert.ok(removedPosts.posts.some(p=>p.id===parent));
 assert.equal((await send('/api/review/lounge',{...removal,id:reply},reviewer)).status,200);
 for(let i=0;i<31;i++)await db.prepare("INSERT INTO school_lounge_messages(id,user_id,author,room,body,status,created_at) VALUES (?,?,?,?,?,'queued',?)").bind(crypto.randomUUID(),'runtime-student','Runtime Student','study-questions','Pagination fixture '+i,now+i).run();
 const firstPage=await (await getAs('/api/review/lounge?room=study-questions',owner)).json();
 const secondPage=await (await getAs('/api/review/lounge?room=study-questions&offset=30',owner)).json();
 assert.equal(firstPage.posts.length,30);assert.equal(firstPage.hasMore,true);assert.equal(secondPage.posts.length,1);assert.equal(secondPage.hasMore,false);
 assert.ok(!firstPage.posts.some(p=>p.id===secondPage.posts[0].id));
 await db.prepare('DELETE FROM school_reviewers WHERE user_id=?').bind('runtime-reviewer').run();
 assert.equal((await getAs('/api/review/lounge',reviewer)).status,403);
 assert.equal((await send('/api/review/lounge',{...removal,id:reply,action:'return-to-review'},reviewer)).status,403);

 // Freshness, recovery and the exact configured account grant run through the packaged app.
 await db.prepare('UPDATE school_sessions SET mfa_verified_at=? WHERE user_id=?').bind(Date.now()-600001,'runtime-owner').run();assert.equal((await getAs('/api/review',owner)).status,403);
 await db.prepare('UPDATE school_sessions SET mfa_verified_at=? WHERE user_id=?').bind(Date.now(),'runtime-owner').run();
 const recovering=await privilegedAccount('runtime-recovery','d','reviewer');
 // Recovery is exercised with a separately known disposable recovery hash.
 const recoveryCode='e'.repeat(64);await db.prepare('UPDATE school_staff_factors SET recovery_hash=? WHERE user_id=?').bind(createHash('sha256').update(recoveryCode).digest('hex'),'runtime-recovery').run();
 assert.equal((await send('/api/account/security',{action:'recover-factor',password:testPassword,recoveryCode},recovering)).status,200);assert.equal((await getAs('/api/review',recovering)).status,401);
 assert.equal((await db.prepare('SELECT active FROM school_staff_factors WHERE user_id=?').bind('runtime-recovery').first()).active,0);
 await db.prepare('INSERT INTO school_accounts(user_id,username,display_name,password_hash,recovery_hash,created_at) VALUES(?,?,?,?,?,?)').bind('runtime-added-owner','runtime_added_owner','Runtime Added Owner',passwordHash,'unused',1789375112824).run();
 assert.equal((await mf.dispatchFetch(origin+'/api/health/readiness')).status,200);
 assert.equal((await db.prepare('SELECT role FROM school_reviewers WHERE user_id=?').bind('runtime-added-owner').first()).role,'owner');assert.equal((await db.prepare('SELECT role FROM school_reviewers WHERE user_id=?').bind('runtime-owner').first()).role,'owner');
 await db.prepare('DELETE FROM school_reviewers WHERE user_id=?').bind('runtime-added-owner').run();await mf.dispatchFetch(origin+'/api/health/readiness');assert.equal(await db.prepare('SELECT role FROM school_reviewers WHERE user_id=?').bind('runtime-added-owner').first(),null,'Consumed grant must not silently regrant access');
 for(const country of ['US','CA']){const diagnostic=await(await countryFetch('/api/health/rights',country)).json();assert.equal(diagnostic.edgeCountryKnown,true);assert.equal(diagnostic.applicationCountryKnown,true);assert.equal(diagnostic.embeddedPlaybackEligible,country==='US');}
 console.log('Packaged Worker passed: study, native sessions, canonical audit, administration visibility, role enforcement, lounge removal, private restoration, independent approval, parent-text privacy, pagination, and revoked access.');
}finally{await mf.dispose();}
