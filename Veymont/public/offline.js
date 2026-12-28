// Dual entry point. In a browser add a save action. The scoped service worker
// renders /offline directly from explicit local selections, never from a page cache.
(() => {
 'use strict';
 const bucket='veymont-study-v1',shelf='/offline';
 const route=/^\/(?:curriculum\/[1-4]\/[1-3]|courses\/[a-z0-9-]+(?:\/[1-9]\d{0,2})?|bible\/[a-z0-9-]+\/[1-9]\d{0,2}|(?:lesson|guided(?:\/plan)?)\/[1-9]\d{0,3}|(?:topics|seminary|languages)\/[a-z0-9-]+\/[1-9]\d?|(?:close-reading|new-testament)\/[a-z0-9-]+\/[1-9]\d{0,2}\/[1-5])$/;
 const urlFor=path=>location.origin+shelf+'?study='+encodeURIComponent(path);
 const escape=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 // Rebuild the document from a finite list of plain text fields. Even an
 // accidental extra response field must stay out of both the file and CacheStorage.
 function decode(raw,path){
  function text(s){
   if(typeof s!=='string'||!s.trim()||s.length>32000)throw Error('Invalid study text');
   return s;
  }
  if(!route.test(path)||raw.version!==1||raw.path!==path||!Array.isArray(raw.sections)||
    !raw.sections.length||raw.sections.length>200)throw Error('Invalid study');
  const sections=raw.sections.map(({title,lines})=>{
   if(!Array.isArray(lines)||!lines.length||lines.length>100)throw Error('Invalid section');
   return {title:text(title),lines:lines.map(text)};
  });
  return {version:1,path,title:text(raw.title),sections};
 }
 const policy="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'";
 function sheet(title,body,online=true){
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
   '<meta name="robots" content="noindex,noarchive"><meta http-equiv="Content-Security-Policy" content="'+(online?policy:policy.replace("form-action 'self'","form-action 'none'"))+'">'+
   '<title>'+escape(title)+' · Veymont</title><style>'+
   'body{margin:0 auto;padding:1.5rem max(5vw,1rem) 4rem;max-width:42rem;background:#faf5e9;color:#352317;font:1.18rem/1.62 Georgia,serif;overflow-wrap:anywhere}'+
   'header{border-bottom:3px double #a48860;padding:.65em 0;letter-spacing:.12em;text-transform:uppercase;font-size:.9rem}'+
   'h1,h2{line-height:1.16;color:#402719}h1{font-size:clamp(2.15rem,7vw,3rem);margin:.65em 0}h2{margin:.85em 0 .45em;font-size:1.55rem}'+
   'p{margin:.75em 0}a,button,summary{color:#763624;text-underline-offset:.23em}summary,button{cursor:pointer}'+
   'nav,summary,button,small{font-size:1rem}nav,li,section{border-top:1px solid #c7b28c;padding:.65em 0}nav{display:flex;gap:.5em 1.3em;flex-wrap:wrap}'+
   'a,button{display:inline-block;padding:.55em 0}summary{padding:.55em 0}ul{padding:0;list-style:none}li{padding:0}button{font-family:inherit;border:1px solid;background:transparent;padding:.5em .7em}'+
   'details ol{columns:2;column-width:12rem}details li{break-inside:avoid;border:0}section{scroll-margin-top:1rem}'+
   '@media print{body{background:white;color:black}nav,details,form{display:none}h2{break-after:avoid}}'+
   '</style></head><body><header id="top">Veymont &nbsp; · &nbsp; Offline study</header><main><h1>'+escape(title)+'</h1>'+body+'</main></body></html>';
 }
 function render(pack,file=false){
  const toc=pack.sections.length>4?'<details><summary>Contents</summary><ol>'+pack.sections.map((s,i)=>
   '<li><a href="#part-'+i+'">'+escape(s.title)+'</a></li>').join('')+'</ol></details>':'';
  const bar=file?'':'<nav><a href="/offline">Offline shelf</a><a href="'+pack.path+'">Open online</a>'+
   '<a href="?file='+encodeURIComponent(pack.path)+'">Download HTML</a></nav>';
  const body=pack.sections.map(({title,lines},i)=>'<section id="part-'+i+'"><h2>'+escape(title)+'</h2>'+
   lines.map(line=>'<p>'+escape(line)+'</p>').join('')+(toc?'<nav><a href="#top">Contents</a></nav>':'')+'</section>').join('');
  const credit=/^\/(?:courses\/|guided\/plan\/|new-testament\/.+\/4$)/.test(pack.path)?
   '<p><small>Cross-references adapted from OpenBible.info, www.openbible.info/labs/cross-references/ (CC BY).</small></p>':'';
  const remove=file?'':'<details><summary>Remove from this browser</summary><form action="/offline" method="post">'+
   '<p>This removes only this offline copy. Your notebook and progress stay as they are.</p>'+
   '<button name="remove" value="'+pack.path+'">Remove this copy</button></form></details>';
  return sheet(pack.title,bar+'<p><small>Read the references in your own King James Bible. Record your observations on paper and return online to submit work.</small></p>'+toc+body+credit+remove,!file);
 }
 const filename=path=>'Veymont-'+path.slice(1).replaceAll('/','-')+'.html';
 function response(html,file){
  const headers={'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':policy+"; frame-ancestors 'none'",
   'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'same-origin'};
  if(file)headers['Content-Disposition']='attachment; filename="'+filename(file)+'"';
  return new Response(html,{headers});
 }
 async function reader(req,url){
  try{
   const store=await caches.open(bucket);
   if(req.method==='POST'){
    const key=(await req.formData()).get('remove');
    if(typeof key!=='string'||!route.test(key))throw Error('Invalid selection');
    await store.delete(urlFor(key));
    return Response.redirect(location.origin+shelf,303);
   }
   const file=url.searchParams.get('file'),key=file||url.searchParams.get('study');
   if(key){
    const item=await store.match(urlFor(key));
    if(!item)return response(sheet('Study unavailable','<p>This study is no longer saved in this browser.</p><a href="/offline">Offline shelf</a>'));
    return response(render(decode(await item.json(),key),!!file),file);
   }
   const links=[];
   for(const request of (await store.keys()).reverse()){
    const path=new URL(request.url).searchParams.get('study');
    if(!path||!route.test(path))continue;
    const item=await store.match(request);
    if(!item)continue;
    const title=decodeURIComponent(item.headers.get('X-Study-Title')||'');
    links.push('<li><a href="'+urlFor(path)+'">'+escape(title||path)+'</a></li>');
   }
   const list=links.length?'<ul>'+links.join('')+'</ul>':'<p>Your shelf is empty. When connected, open a course or lesson and choose Save offline.</p>';
   return response(sheet('Offline shelf','<p>Bookmark this page and reopen it in the same browser, even without a connection.</p>'+list+
    '<p><small>These studies use references. Bring your King James Bible. Clearing site data may erase this shelf. Download a copy before a long trip.</small></p>'+
    '<nav><a href="/courses">Browse courses online</a><a href="/my-study">My Study online</a></nav>'));
  }catch{
   return response(sheet('Shelf unavailable','<p>This browser could not open the saved copy. Check site storage or save the study again when connected.</p><a href="/offline">Try the shelf</a>'));
  }
 }

 if(typeof document==='undefined'){
  self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
  self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
  self.addEventListener('fetch',event=>{
   const req=event.request,url=new URL(req.url);
   if(req.mode!=='navigate'||url.origin!==location.origin||![shelf,shelf+'/'].includes(url.pathname))return;
   if(req.method==='POST'){
    const origin=req.headers.get('Origin');
    if(url.search||!(origin===location.origin||!origin&&req.referrer?.startsWith(location.origin+shelf+'?study=')))return;
   }else if(req.method!=='GET'||url.search&&!([...url.searchParams].length===1&&route.test(url.searchParams.get('study')||url.searchParams.get('file'))))return;
   event.respondWith(reader(req,url));
  });
  return;
 }

 async function enable(){
  const registration=await navigator.serviceWorker.register('/offline.js',{scope:shelf,updateViaCache:'none'});
  const worker=registration.active||registration.waiting||registration.installing;
  if(!worker)throw Error('Offline reader unavailable');
  // The current study page is outside this worker's scope. serviceWorker.ready
  // would wait for a worker controlling that page instead of the shelf.
  if(worker.state!=='activated')await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Reader not ready')),12000);
   worker.addEventListener('statechange',()=>{
    if(worker.state==='activated'||worker.state==='redundant'){
     clearTimeout(timer);
     if(worker.state==='activated')resolve();else reject(Error('Reader unavailable'));
    }
   });
  });
 }
 const path=location.pathname.replace(/\/+$/,'');
 const create=(tag,text,css='')=>{
  const element=document.createElement(tag);element.textContent=text;element.className=css;
  return element;
 };
 const mount=document.getElementById('offline-shelf');
 if(mount){
  // Recover an existing shelf if its registration was lost while data remains.
  const recover=create('button','Reconnect this browser','text-button'),info=create('p','','small');
  recover.type='button';info.setAttribute('role','status');mount.append(recover,info);
  recover.onclick=async()=>{
   recover.disabled=true;
   try{
    await enable();
    const open=create('a','Open offline shelf');open.href=shelf;
    recover.replaceWith(open);open.focus();
   }
   catch{info.textContent='The offline reader is unavailable. Use Download HTML on a study page.';recover.disabled=false}
  };
  return;
 }
 const heading=document.querySelector('main h1');
 if(!heading||!route.test(path))return;
 const nav=create('nav','','offline-actions');
 nav.setAttribute('aria-label','Offline study');
 const book=/^\/courses\/[a-z0-9-]+$/.test(path);
 const save=create('button',book?'Save course offline':'Save offline','text-button');
 const link=create('a','Offline shelf'),file=create('a','Download HTML');
 const status=create('span','','small');
 save.type='button';link.href=shelf;file.hidden=true;
 status.setAttribute('role','status');nav.append(save,link,file,status);
 // The Bible heading is part of the previous/next chapter controls.
 const tools=document.querySelector('.f-compass .annotations');
 if(tools)tools.append(nav);else (book&&document.querySelector('main .subtitle')||heading).after(nav);
 save.onclick=async()=>{
  save.disabled=true;status.textContent='Preparing study notes and references…';
  try{
   const result=await fetch('/offline-pack'+path,{credentials:'omit',cache:'no-store',redirect:'error'});
   if(!result.ok||!result.headers.get('Content-Type')?.startsWith('application/json'))throw Error('No pack');
   const pack=decode(await result.json(),path);
   if(file.href)URL.revokeObjectURL(file.href);
   file.href=URL.createObjectURL(new Blob([render(pack,true)],{type:'text/html;charset=utf-8'}));
   file.download=filename(path);file.hidden=false;
   try{
    await enable();
    const store=await caches.open(bucket);
    await store.put(urlFor(path),new Response(JSON.stringify(pack),{
     headers:{'Content-Type':'application/json','X-Study-Title':encodeURIComponent(pack.title)}
    }));
    status.textContent='Saved on this browser. Bookmark the offline shelf and bring your King James Bible.';
    save.textContent='Update offline copy';
   }catch{
    status.textContent='This browser could not save to the shelf. Choose Download HTML to keep a copy with references.';
   }
  }catch{status.textContent='Could not prepare the study. Check your connection and try again.'}
  save.disabled=false;
 };
})();
