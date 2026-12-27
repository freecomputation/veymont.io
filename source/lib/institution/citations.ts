export type Citation={id:string;title:string;author:string;url:string;date?:string;edition?:string;locator?:string};
export function citationText(input:Citation,format:string){const c=Object.fromEntries(Object.entries(input).map(([k,v])=>[k,typeof v==='string'?v.replace(/\s+/g,' ').trim():v])) as Citation;const access=new Date().toISOString().slice(0,10),year=c.date?.slice(0,4)||'n.d.',loc=c.locator?`, ${c.locator}`:'';
 if(format==='bibtex'){const escape=(s:string)=>s.replace(/[\\{}]/g,x=>'\\'+x).replace(/[\r\n]/g,' ');return `@misc{${c.id.replace(/[^A-Za-z0-9]/g,'_')},\n  author = {${escape(c.author)}},\n  title = {${escape(c.title)}},\n  year = {${year}},\n  url = {${escape(c.url)}},\n  note = {${escape([c.edition,c.locator,'Accessed '+access].filter(Boolean).join('; '))}}\n}`;}
 if(format==='ris')return `TY  - ELEC\nID  - ${c.id}\nTI  - ${c.title}\nAU  - ${c.author}\nPY  - ${year}\nUR  - ${c.url}\nY2  - ${access}\nN1  - ${[c.edition,c.locator].filter(Boolean).join('; ')}\nER  - \n`.replace(/\r/g,'');
 if(format==='mla')return `${c.author}. “${c.title}.” Veymont, ${c.date||'n.d.'}${loc}. ${c.url}. Accessed ${access}.`;
 return `${c.author}. “${c.title}.” Veymont${c.edition?'. '+c.edition:''}${loc}. ${c.date||'n.d.'}. Accessed ${access}. ${c.url}.`;
}
