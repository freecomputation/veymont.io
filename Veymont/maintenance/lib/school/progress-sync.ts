import 'server-only';
import { InputError } from './http';
import type { SchoolDB } from './database';
import { unpack, studentRecords, mergePositions, publicPosition, type ResumePositions } from '../../school/progress.mjs';
import books from '../../public/scripture/index.json';
import chapterMarks from '../../school/milestones.json';
import seminarMarks from '../../school/places.json';

type Fields = Record<string, unknown>;
type Snapshot = { revision:number; data:Fields | null };
type Row = { revision:number; snapshot:string };
export const maxSyncBytes = 1024 * 1024;
const object = (o:unknown): o is Fields => o !== null && typeof o === 'object' && !Array.isArray(o);
const fields = (o:unknown, keys:string[]): o is Fields => object(o) && Object.keys(o).every(k => keys.includes(k));
const number = (n:unknown, min:number, max:number): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
const index = (key:string, max:number) => /^[1-9]\d{0,3}$/.test(key) && +key <= max;
const amount = (value:unknown) => number(value,0,100_000_000);
function date(s:unknown) {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s)) return false;
  const stamp = Date.parse(s+'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10) === s;
}
function bookmarks(o:unknown) {
  return object(o) && Object.entries(o).every(([key,stamp]) => {
    if (!/^(0|[1-9]\d?):[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(key)) return false;
    const [book,chapter] = key.split(':').map(Number);
    return books[book]?.chapters >= chapter && number(stamp,1,Number.MAX_SAFE_INTEGER);
  });
}
function location(o:unknown, kind:'courses'|'bible'|'close-reading') {
  const reading = kind === 'bible';
  const keys = reading ? ['url','name','verse','last'] : ['url','name'];
  const loc = kind === 'close-reading' ? { url:o } : o;
  if (!fields(loc,keys) || typeof loc.url !== 'string') return false;
  const m = /^\/(courses|bible|close-reading)\/([a-z0-9-]+)\/(paper|[1-9]\d{0,2})(?:\/([1-4]))?$/.exec(loc.url);
  if (!m || m[1] !== kind || (m[4] && kind !== 'close-reading')) return false;
  const book = books.find(b => b.id === m[2]);
  if (!book || (m[3] === 'paper' ? kind !== 'courses' : +m[3] > book.chapters)) return false;
  const name = m[3] === 'paper' ? book.name+' · Final paper' : (book.id === 'psalms'?'Psalm':book.name)+' '+m[3];
  return (!('name' in loc) || loc.name === name)
    && (!('verse' in loc) || number(loc.verse,1,999))
    && (!('last' in loc) || number(loc.last,Number(loc.verse),999));
}
function resumePositions(o:unknown):o is ResumePositions {
  const stamp=(v:unknown)=>number(v,1,4102444800000);
  return fields(o,['items','removed','clear']) && object(o.items) && object(o.removed)
    && fields(o.clear,['all','film','audio']) && Object.values(o.clear).every(stamp)
    && Object.keys(o.items).length<=100 && Object.keys(o.removed).length<=100
    && Object.entries(o.removed).every(([k,v])=>publicPosition(k,null)===true && stamp(v))
    && Object.entries(o.items).every(([k,v])=>{
      const safe=publicPosition(k,v);
      return object(v) && object(safe) && Object.keys(v).length===Object.keys(safe).length
        && Object.entries(v).every(([key,value])=>(safe as Fields)[key]===value);
    });
}
function validField(key:string, o:unknown) {
  switch (key) {
    // Subjects 1–11 have 16 lessons. Seminary s1–s6 uses cases 1–6 and practicum 7.
    // Language tracks l1–l3 have 12 lessons. All use 17 for the best examination
    // score. Only subjects and seminary courses use 18 for a reviewed paper.
    // The server accepts only numeric marks, never text or individual answers.
    case 'academics':
      return object(o) && Object.entries(o).every(([k,v]) =>
        /^(?:(?:[1-9]|1[01])-(?:[1-9]|1[0-8])|s[1-6]-(?:[1-7]|1[78])|l[1-3]-(?:[1-9]|1[0-2]|17)|t(?:[1-9]\d?|1\d\d|2[0-5]\d|260)-(?:[1-5]|17)|b(?:[1-9]|1\d|2[0-7])-[12]|d(?:[1-9]|1[0-4])-1)$/.test(k) && number(v,1,k.endsWith('-17') ? (k.startsWith('t') ? 5 : 8) : 1));
    case 'daily':
      return fields(o,['done','pace']) && typeof o.pace === 'number' && [365,730,1189].includes(o.pace)
        && object(o.done) && Object.entries(o.done).every(([k,d])=>index(k,1189)&&date(d));
    case 'guided':
      return fields(o,['last','lessons']) && number(o.last,1,360) && object(o.lessons)
        && Object.entries(o.lessons).every(([k,v])=>index(k,360)&&number(v,1,3));
    case 'record':
      // The per-device recording switch and ordered answer history stay local.
      return fields(o,['paused','days','lessons','recent']) && o.paused === false && o.recent === ''
        && object(o.days) && Object.entries(o.days).every(([k,v])=>date(k)&&amount(v))
        && object(o.lessons) && Object.entries(o.lessons).every(([k,t])=>
          index(k,9999) && Array.isArray(t) && t.length===4 && t.every(amount) && t[0]>=t[1]);
    case 'books':
    case 'place':
      return fields(o,['done','pass']) && typeof o.pass === 'string' && number(o.done,0,1255)
        && unpack(o.pass,key==='books'?chapterMarks:seminarMarks)?.done === o.done;
    case 'chapter': return location(o,'bible');
    case 'study-location': return location(o,'courses');
    case 'close-location': return location(o,'close-reading');
    case 'bookmarks': return bookmarks(o);
    case 'diplomas': return studentRecords().allowed(o);
    case 'resume': return resumePositions(o);
    case 'receipts':
      return object(o) && Object.keys(o).length <= 128 && Object.entries(o).every(
        ([k,n])=>/^[0-9a-f]{32}$/.test(k) && number(n,1,Number.MAX_SAFE_INTEGER));
    default: return false;
  }
}
export function validate(snapshot:unknown): asserts snapshot is Fields {
  if (!object(snapshot) || !Object.entries(snapshot).every(([k,v])=>validField(k,v))) {
    throw new InputError('Progress data was not recognised. Your saved copy is unchanged.');
  }
}
export async function readProgress(db:SchoolDB, userId:string):Promise<Snapshot> {
  const row = await db.prepare('SELECT revision,snapshot FROM school_study_sync WHERE user_id=?')
    .bind(userId).first<Row>();
  if (!row) return {revision:0,data:null};
  const data:unknown = JSON.parse(row.snapshot);
  validate(data);
  return {revision:row.revision,data};
}

// The session supplies the owner. The client's ID only guards against a
// tab left open when a different reader signed in on the same browser.
export async function saveProgress(db:SchoolDB,userId:string,body:Fields) {
  if (body.userId !== userId) throw new InputError('Sign in to the account linked to this browser.',403);
  const {revision,data} = body;
  if (!fields(body,['userId','revision','data']) || !number(revision,0,Number.MAX_SAFE_INTEGER-1)) {
    throw new InputError('Check the progress revision.');
  }
  validate(data);
  const prior = await readProgress(db,userId);
  if (prior.revision !== revision) return {status:409, snapshot:prior};

  // A cookie may contain a prefix token or a sparse selection. Always keep
  // both sets of verified milestones even when the arriving device is empty.
  const merged = {...data};
  // A client that does not sync playback positions must leave them alone.
  // A browser without per-device consent must not erase another browser's diploma record.
  if (prior.data?.diplomas) {
    merged.diplomas=data.diplomas ? studentRecords().merge(prior.data.diplomas,data.diplomas) : prior.data.diplomas;
  }
  const oldPlaces=prior.data?.resume;
  if(resumePositions(oldPlaces)||resumePositions(data.resume)){
    merged.resume=mergePositions(oldPlaces as ResumePositions|undefined,data.resume as ResumePositions|undefined);
  }
  // Older clients omit the subject ledger. They cannot erase work done elsewhere.
  if (object(prior.data?.academics)) {
    const marks: Fields = object(data.academics) ? {...data.academics} : {};
    for (const [k,n] of Object.entries(prior.data.academics)) {
      marks[k] = Math.max(Number(n),Number(marks[k] ?? 0));
    }
    merged.academics = marks;
  }
  for (const [key,table] of [['books',chapterMarks],['place',seminarMarks]] as const) {
    const old = prior.data?.[key], fresh = data[key];
    if (!object(old)) continue;
    const before = unpack(String(old.pass),table)!;
    const now = unpack(object(fresh)?String(fresh.pass):'',table)!;
    const {done,pass} = before.union(now);
    merged[key] = {done,pass};
  }
  const payload = JSON.stringify(merged);
  if (new TextEncoder().encode(payload).length > maxSyncBytes-256) throw new InputError('Progress is too large to sync.',413);
  // The revision check and write are a single SQLite statement. First writers
  // race on the user primary key, later ones on the expected revision.
  const result = revision === 0
    ? await db.prepare('INSERT INTO school_study_sync (user_id, revision, snapshot, updated_at) VALUES (?,1,?,?) ON CONFLICT(user_id) DO NOTHING')
        .bind(userId,payload,Date.now()).run()
    : await db.prepare('UPDATE school_study_sync SET revision=revision+1, snapshot=?, updated_at=? WHERE user_id=? AND revision=?')
        .bind(payload,Date.now(),userId,revision).run();
  if (!result.meta.changes) return {status:409,snapshot:await readProgress(db,userId)};
  return {status:200,snapshot:{revision:revision+1,data:merged}};
}
