// Regenerate the optional local reading films with Node, sharp, ffmpeg and the
// Cormorant Garamond / Liberation Serif fonts. Production serves the MP4s directly.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
const films=JSON.parse(fs.readFileSync('school/films.json','utf8'));
const dir='.sites-runtime/film-frames/';
fs.mkdirSync(dir,{recursive:true});
fs.mkdirSync('public/films',{recursive:true});
const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;');
async function width(text,size,face,bold=false){
 const info=await sharp({text:{text:esc(text),font:face+(bold?' Bold ':' ')+size}}).metadata();
 return info.width;
}
const roman='I II III IV V VI VII VIII'.split(' ');
for(const [k,f] of films.entries()){
 for(const [i,[ref,title,body]] of f.slides.entries()){
  const heading='Cormorant Garamond',type='Liberation Serif';
  let ts=75;
  while(await width(title,ts,heading,true)>1120)ts-=2;
  const lines=[];let line='';
  for(const word of body.split(' ')){
   const next=(line+' '+word).trim();
   if(await width(next,43,type)>1030){lines.push(line);line=word}else line=next;
  }
  lines.push(line);
  if(lines.length>4)throw Error(body);
  const text=(s,y,size,color,attrs='')=>`<text x="640" y="${y}" fill="${color}" font-size="${size}" ${attrs}>${esc(s)}</text>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
  <defs><radialGradient id="ink" r="70%"><stop stop-color="${['#393024','#2f3831','#313033','#3e2821'][k]}"/><stop offset="1" stop-color="#190e09"/></radialGradient></defs>
  <rect width="1280" height="720" fill="url(#ink)"/>
  <g fill="none" stroke="#ccab6e"><rect x="28" y="28" width="1224" height="664"/><rect x="36" y="36" width="1208" height="648" opacity=".45"/>
  <path d="M140 143H1139M440 348H604M676 348H840M640 321V372M623 338H657" stroke-width="2"/>
  <circle cx="640" cy="347" r="30" opacity=".5"/></g>
  <g text-anchor="middle" font-family="${type}">
  ${text(ref.toUpperCase(),111,29,'#e4bf83','letter-spacing="6"')}
  ${text(title,262,ts,'#fff1d2','font-weight="bold" font-family="'+heading+'"')}
  ${lines.map((s,j)=>text(s,505+(j-(lines.length-1)/2)*55,43,'#f6e4c8')).join('')}
  ${text(roman[i],647,27,'#d4b77f','letter-spacing="3"')}</g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(dir+i+'.png');
 }
 execFileSync('ffmpeg',['-nostdin','-v','error','-y','-framerate','1/14','-i',dir+'%d.png','-i','public/listen/'+f.track+'.mp3','-vf',"fps=16,drawbox=x=40:y=672:w=1200:h=3:color=0xb89a5a@0.35:t=fill,drawbox=x=40:y=672:w=1200:h=3:color=0xebd096@0.95:t=fill:enable='between(mod(t,14),13,14)',"+f.slides.map((_,i)=>{
   const t=14*i;
   return "fade=in:st="+t+":d=0.5:enable='between(t,"+t+","+(t+1)+")',fade=out:st="+(t+13.5)+":d=0.5:enable='between(t,"+(t+13)+","+(t+13.999)+")'";
  }).join(','),'-t','112','-c:v','libx264','-threads','3','-preset','fast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','104k','-movflags','+faststart','public/films/'+f.slug+'.mp4']);
 await sharp(dir+'0.png').resize(880).jpeg({quality:85}).toFile('public/films/'+f.slug+'.jpg');
 console.log('Rendered',f.slug);
}
