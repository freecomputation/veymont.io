// A milestone token covers the first N lessons. For gaps, each hex digit
// covers four consecutive lessons, starting with its least significant bit.
function state(table, digits) {
  const valid = n => Number.isInteger(n) && n >= 1 && n <= table.length;
  const has = n => valid(n) && Boolean(digits[(n - 1) >> 2] & (1 << ((n - 1) & 3)));
  let done = 0, first = 1;
  for (let n = 1; n <= table.length; n++) {
    if (has(n)) {
      done++;
      if (first === n) first++;
    }
  }
  const pass = first === done + 1
    ? table[done - 1] || ''
    : 'x' + digits.map(digit => digit.toString(16)).join('');
  const current = {
    done, first, has, pass,
    union(other) {
      const joined = digits.slice();
      for (let n = 1; n <= table.length; n++) {
        if (other.has(n)) joined[(n - 1) >> 2] |= 1 << ((n - 1) & 3);
      }
      return state(table, joined);
    },
    with(n) {
      if (!valid(n) || has(n)) return current;
      const next = digits.slice();
      next[(n - 1) >> 2] |= 1 << ((n - 1) & 3);
      return state(table, next);
    }
  };
  return current;
}

export function unpack(pass, table) {
  if (typeof pass !== 'string') return null;
  const width = Math.ceil(table.length / 4);
  if (pass.startsWith('x')) {
    if (pass.length !== width + 1 || !/^x[0-9a-f]+$/.test(pass)) return null;
    const digits = Array.from(pass.slice(1), c => parseInt(c, 16));
    const remainder = table.length % 4;
    if (remainder && digits[width - 1] >= 1 << remainder) return null;
    return state(table, digits);
  }
  let count = 0;
  if (pass !== '') {
    if (!/^[0-9a-f]{32}$/.test(pass)) return null;
    count = table.indexOf(pass) + 1;
    if (!count) return null;
  }
  const digits = Array(width).fill(0);
  digits.fill(15, 0, Math.floor(count / 4));
  if (count % 4) digits[Math.floor(count / 4)] = (1 << (count % 4)) - 1;
  return state(table, digits);
}

export function requestState(request, key, table) {
  const prefix = key + '=';
  const entry = request.headers.get('Cookie')?.split(/;\s*/).find(c => c.startsWith(prefix));
  return unpack(entry?.slice(prefix.length), table) ?? unpack('', table);
}

// The same allowlist runs before upload in the classic browser script. Keep it
// self-contained so an independent copy needs no module loader or eval.
export function publicPosition(key,row){
 if(typeof key!=='string'||key.length>190)return null;
 const [kind,...rest]=key.split(':'),id=rest.join(':');
 const slug=/^[a-z0-9][a-z0-9-]{0,79}$/,watch=/^\/watch\/[a-z0-9][a-z0-9-]{0,79}$/;
 const reading=/^\/(?:watch\/[a-z0-9-]+|library\/pg-\d+|(?:study|encyclopedia|resources|institute)\/[a-z0-9-]+\/[a-z0-9-]+|(?:language|atlas|dictionary\/historical|collections)\/[a-z0-9-]+|scripture\/[a-z0-9-]+\/\d+\/\d+|scripture\/index\?book=[a-z0-9-]+&chapter=\d{1,3}|(?:bible|courses)\/[a-z0-9-]+\/\d+|(?:lesson|guided(?:\/plan)?)\/\d+|close-reading\/[a-z0-9-]+\/\d+(?:\/[1-3])?|new-testament\/[a-z0-9-]+\/\d+(?:\/[1-5])?|(?:topics|languages|seminary)\/[a-z0-9-]+\/(?:\d+|exam)|questions\/[a-z0-9-]+(?:\/guide)?|bibliography\/(?:read\/pg-\d+|volume\/[a-z0-9-]+|homiletic\/[a-z0-9-]+\/\d+|treasury\/(?:\d+|indexes)|luther))$/;
 const desk=/^\/desk-tools#(?:read\/\d{1,2}\/\d{1,3}|(?:academy|lectures|archive)\/\d{1,7})$/;
 const href=row?.href,clearing=row===null;
 if(!clearing&&(typeof href!=='string'||href.length>210))return null;
 let valid=false;
 switch(kind){
  case 'reading':valid=(reading.test(id)||desk.test(id))&&(clearing||href===id||
   /^(?:\/bibliography\/read|\/library)\/pg-\d+$/.test(id)&&href.startsWith(id)&&/^\?offset=\d{1,6}$/.test(href.slice(id.length))||
   id.startsWith('/collections/')&&href.startsWith(id)&&/^\?leaf=\d{1,6}$/.test(href.slice(id.length)));break;
  case 'media':valid=/^\/(?:lectures\/readings\/\d{3}|resources\/[a-z0-9-]{1,50}\/[a-z0-9-]{1,85})$/.test(id)&&(clearing||href===id);break;
  case 'film':valid=slug.test(id)&&(clearing||href==='/watch/'+id);break;
  case 'sermon':valid=/^\d{8,22}$/.test(id)&&(clearing||watch.test(href));break;
  case 'publisher':valid=/^\d{8,22}$/.test(id)&&(clearing||href.endsWith('#publisher-player')&&watch.test(href.split('#')[0])&&href.split('#').length===2);break;
  case 'youtube':valid=/^[a-zA-Z0-9_-]{11}$/.test(id)&&(clearing||watch.test(href)||href==='/desk-tools#lectures');break;
  case 'music':valid=slug.test(id)&&(clearing||href==='/music#'+id);break;
  case 'desk-audio':valid=/^\d{3}$/.test(id)&&(clearing||/^\/desk-tools#read\/\d{1,2}\/\d{1,3}\/0\/\d{3}$/.test(href)&&href.endsWith('/'+id));break;
  case 'desk-voice':valid=desk.test(id)&&!id.includes('#archive/')&&(clearing||href===id);break;
  case 'bible':valid=/^[a-z0-9-]{1,30}\/\d{1,3}$/.test(id)&&(clearing||href==='/bible/'+id+'#reading-actions');break;
  case 'lecture':valid=watch.test(id)&&(clearing||Number.isInteger(row.time)&&row.time>=1&&row.time<=6&&href===id+'#scene-'+row.time);break;
  case 'nt':valid=/^\/new-testament\/[a-z0-9-]{1,30}\/\d{1,3}\/[1-5]:\d{1,3}(?:-\d{1,3})?$/.test(id)&&
   (clearing||href===rest[0]+(rest[1].includes('-')?'#nt-listening':'#v'+rest[1]));break;
  case 'clip':valid=/^\/watch\/[a-z0-9-]{1,80}:[a-z0-9-]{1,30}\/\d{1,3}\/\d{1,3}(?:-\d{1,3})?$/.test(id)&&
   (clearing||href.startsWith(rest[0])&&/^#(?:scene-[1-6]|kjv-reading)$/.test(href.slice(rest[0].length)));break;
 }
 if(!valid||clearing)return valid?true:null;
 const {time,duration,updated}=row;
 const bounded=n=>Number.isFinite(n)&&n>=0&&n<=1e8;
 if(!bounded(time)||!bounded(duration)||!Number.isSafeInteger(updated)||updated<=0||updated>4102444800000)return null;
 const out={time,duration,updated,href};
 if(kind==='reading'){
  if(Number.isFinite(row.ratio)&&row.ratio>=0&&row.ratio<=1)out.ratio=row.ratio;
  if(typeof row.anchor==='string'&&/^(?:v\d{1,3}|(?:p|entry|section|leaf|scene|case)-\d{1,7}|reading|teaching|discussion|study|transcript|archivetext|guided-work|lessontext|unitlecture|check)$/.test(row.anchor))out.anchor=row.anchor;
  if(Number.isInteger(row.offset)&&Math.abs(row.offset)<=1e8)out.offset=row.offset;
  for(const field of ['pin','segment'])if(bounded(row[field]))out[field]=row[field];
  if(Number.isInteger(row.verse)&&row.verse>0&&row.verse<=999)out.verse=row.verse;
 }
 if(kind==='bible'){
  if(typeof row.track!=='string'||!/^lv-kjv-[a-z0-9-]{1,72}$/.test(row.track)||!Number.isInteger(row.verse)||row.verse<1||row.verse>999||!['chapter','verse','endless'].includes(row.mode))return null;
  out.track=row.track;out.verse=row.verse;out.mode=row.mode;
 }
 return out;
}

// A newer explicit clear beats an old offline copy. Group clear dates also
// cover forgotten devices and do not retain a list of the erased references.
export function mergePositions(left,right){
 const items={},removed={},clear={};
 const group=k=>/^(bible|nt|clip|desk-audio):/.test(k)?'audio':k.startsWith('film:')?'film':'';
 for(const source of [left,right]){
  for(const [k,t] of Object.entries(source?.clear||{}))clear[k]=Math.max(clear[k]||0,t);
  for(const [k,t] of Object.entries(source?.removed||{}))removed[k]=Math.max(removed[k]||0,t);
  for(const [k,item] of Object.entries(source?.items||{}))if(!items[k]||item.updated>items[k].updated)items[k]=item;
 }
 for(const k of new Set([...Object.keys(items),...Object.keys(removed)])){
  const cut=Math.max(clear.all||0,clear[group(k)]||0);
  if((removed[k]||0)<=cut)delete removed[k];
  if((items[k]?.updated||0)<=Math.max(cut,removed[k]||0))delete items[k];
  else delete removed[k];
 }
 const recent=(rows,date)=>Object.fromEntries(Object.entries(rows).sort(([a,x],[b,y])=>date(y)-date(x)||(a<b?-1:1)).slice(0,100));
 return {items:recent(items,x=>x.updated),removed:recent(removed,x=>x),clear};
}
