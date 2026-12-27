import {films} from './data.mjs';
const talks=[
 ['creation','The Creation of All Things','Genesis 1','Jim Scudder','1:00:49','719221852104774','genesis/1'],
 ['prayer','Instructions on Prayer','Luke 11','Nathan Steadman','41:50','82726152643168','luke/11'],
 ['rest','Our Shepherd’s Provision of Rest','Hebrews 4 · Psalm 23:2','Michael DeVries','48:20','752615242463','hebrews/4'],
 ['faith','The Righteous Shall Live by Faith','Romans 1:17','Dave Jenkins','25:19','92926204162909','romans/1'],
 ['salvation','The Source of Our Salvation','Hebrews 5:7–10','Richard D. Phillips','44:34','210131618522','hebrews/5'],
 ['israel','God’s Salvation Plan','Romans 11:26–27','Douglas Salyer','17:02','222202235272441','romans/11'],
 ['resurrection','When the Resurrection Governs Your Life','1 Corinthians 15:58','Armen Thomassian','55:16','1724154359475','1-corinthians/15'],
 ['study','Study Your Bible Correctly! (Part 1)','2 Timothy 2:15','Jason Stuart Young','1:01:45','101026233246408','2-timothy/2']
];
const services=[
 ['bbcgardena','Bible Baptist Church','Alvin Ignacio'],
 ['palmettobaptist','Palmetto Baptist Church','Sam Horn'],
 ['trinityrc','Trinity Reformed Church','John van Eyk'],
 ['src','Springford Reformed Church','W. M. Mulder']
];
const chapters={'first-blessing':'genesis/1',valley:'psalms/23',hands:'john/10',neighbour:'luke/10'};
const pieces=[['matins','Matins','Cello and piano'],['cloister','The Cloister','Chapel organ'],['vespers','Vespers','String quartet']];
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function watchBeside(key){
 const film=films.find(f=>chapters[f.slug]===key);
 const talk=talks.find(t=>t[6]===key);
 return [film&&[film.slug,film.title],talk].filter(Boolean).map(([slug,title])=>`<a href="/watch/${slug}">Watch · ${title}</a>`).join('');
}
const row=(url,t,sub,time)=>`<a class="screen-row" href="/watch/${url}"><span>${t}<small>${sub}</small></span><span>${time}</span></a>`;
const tab=(href,text)=>`<a href="/watch#${href}">${text}</a>`;
const tabs=`<nav class="folio-tabs">${tab('films','Short studies') + tab('sermons','Sermons') + tab('live','Live services')}<a href="/music">Study music</a></nav>`;
function index(){
 return `<p class="eyebrow">The lecture hall</p><h1>Watch</h1>${tabs}
 <section id="films"><h2 class="part">Short studies</h2>
 <p>Take two minutes with one passage. Pause on any question, or read the study at your own pace.</p>
 <div class="film-list">${films.map((f,i)=>`<a href="/watch/${f.slug}"><small>${['I','II','III','IV'][i]} &nbsp; · &nbsp; ${f.ref.replace('-','–')}</small><strong>${f.title}</strong><span>${escape(f.desc)}</span></a>`).join('')}</div></section>
 <section id="sermons"><h2 class="part">Recorded sermons</h2><p>Keep your Bible open. Which verse carries the most weight in the preacher’s argument?</p>
 ${talks.map(([slug,t,ref,name,time])=>row(slug,t,name+' &nbsp; · &nbsp; '+ref,time)).join('')}</section>
 <section id="live"><h2 class="part">Live services</h2><p>Choose a church to open its player here. Services are available when the church is broadcasting. The regular pastor is listed below. Guest preachers may also speak.</p>
 ${services.map(([id,t,p])=>row('live/'+id,t,p,'Webcast')).join('')}</section>
 <p class="small">Opening a guest sermon or service loads a player from SermonAudio. The speakers teach from their own traditions and may use other translations. <a href="/privacy">Privacy</a></p>`;
}
function music(){
 return `<p class="eyebrow">Instrumental music</p><h1>Music for study</h1>
 <p class="lead">Three quiet pieces for a few pages of reading. Leave this tab open while you study in another.</p>
 <section class="listening"><p class="eyebrow">Now selected</p><h2 id="piece">Matins</h2>
 <audio preload="none" id="music" controls src="/listen/matins.mp3">Use the links below to play the music.</audio>
 <label><input id="cycle" type="checkbox" checked> Repeat the collection</label></section>
 ${pieces.map(([id,title,part],i)=>`<a class="screen-row" data-track="${title}" href="/listen/${id}.mp3"${i===0?' aria-current="true"':''}><span>${title}<small>${part}</small></span><span>1:52</span></a>`).join('')}
 <p class="small">Choose a title to play it. These original recordings were made with a music generation tool. Each selection plays in turn until you pause or close this tab.</p>
 <div class="actions"><a href="/bible" target="_blank" rel="noopener">Open the Bible in another tab</a><a href="/courses" target="_blank" rel="noopener">Courses</a></div>`;
}
export function theatre(path,gb){
 const view=(title,body,cls='medium theatre')=>({section:'Watch',title,body,cls});
 if(path==='/music')return view('Music for study',music(),'narrow theatre');
 if(path==='/watch')return view('Watch',index());
 const slug=path.slice(7),film=films.find(x=>x.slug===slug),talk=talks.find(x=>x[0]===slug),live=services.find(x=>'live/'+x[0]===slug);
 if(!film&&!talk&&!live)return;
 const title=film?.title||(live||talk)[1];
 const head=`<p class="crumb"><a href="/watch">Watch</a> &nbsp; / &nbsp; ${live?tab('live','Live services'):film?tab('films','Short studies'):tab('sermons','Recorded sermons')}</p><h1>${title}</h1>`;
 if(film){
  const next=films[(films.indexOf(film)+1)%films.length];
  return view(title,head+`<p>${film.ref.replace('-','–')} &nbsp; · &nbsp; 1:52 &nbsp; · &nbsp; On-screen reading with optional music</p>
  ${gb?'<p>This reading is unavailable in your region. <a href="/standards#rights">Source information</a></p>':`<video class="player" controls playsinline muted preload="none" poster="/films/${slug}.jpg" src="/films/${slug}.mp4" aria-label="${title}">Read the complete study below.</video>
  <div class="actions"><a href="/bible/${chapters[slug]}">Read the chapter</a><a href="#transcript">Study text</a><a href="/watch/${next.slug}">Next film · ${next.title}</a></div>
  <section id="transcript" class="unit"><h2>Study text</h2>${film.slides.map(([ref,t,p])=>`<h3>${escape(t)}</h3><p><i>${ref}.</i> ${escape(p)}</p>`).join('')}</section>`}${tabs}`);
 }
 const key=live?live[0]:talk[5],src=(live?'l/':'v/')+key;
 const rendered=view(title,head+`<p>${live?live[2]+' &nbsp; · &nbsp; Live during services':talk[3]+' &nbsp; · &nbsp; '+talk[2]+' &nbsp; · &nbsp; '+talk[4]}</p>
 <p class="small">${live?'If this church is off air, try another service below or choose a recorded sermon. ':'<a href="/bible/'+talk[6]+'">Read the chapter</a> &nbsp; · &nbsp; '}<a rel="noreferrer" target="_blank" href="https://www.sermonaudio.com/${live?'webcasts':'sermons'}/${key}">Open at SermonAudio</a></p>
 <iframe class="player" title="${title}" src="https://www.sermonaudio.com/embed/classic/player/${src}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>
 ${live?services.filter(s=>s!==live).map(([id,t,p])=>row('live/'+id,t,p,'Webcast')).join(''):''}${tabs}`);
 rendered.description=live?'Join '+title+' when the service is being broadcast. The regular pastor is '+live[2]+'.':'Watch '+talk[3]+' preach on '+talk[2]+' in “'+title+'”. Follow the sermon with the passage open in Veymont.';
 return rendered;
}
