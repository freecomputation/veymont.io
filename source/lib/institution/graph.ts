import {courses} from '../school/curriculum';
import {parsePassage,resolveVerse} from './scripture';
import type {Resource,GraphEdge} from './types';
import {resourcePath} from './types';
export function overlaps(ref:string,id:string){return !!parsePassage(ref)?.some(v=>v.id===id)||resolveVerse(ref)?.id===id;}
export function verseConnections(id:string,records:Resource[]){const edges:GraphEdge[]=[];
 const verse=resolveVerse(id);
 for(const r of records){const refs=[...r.references,...r.claims.flatMap(c=>c.references),...r.transcript.flatMap(t=>t.references)];if(refs.some(ref=>overlaps(ref,id)))edges.push({from:id,to:r.id,relation:'cited by',classification:'Direct Inference',basis:'This resource explicitly cites this verse.',url:resourcePath(r)});else if(verse&&['person','place','event'].includes(r.kind)&&refs.some(ref=>parsePassage(ref)?.some(v=>v.book===verse.book&&v.chapter===verse.chapter)))edges.push({from:id,to:r.id,relation:'chapter context',classification:'Direct Inference',basis:'This resource cites another verse in the same chapter; this is contextual proximity, not a claim that the person, place, or event occurs in this verse.',url:resourcePath(r)});}
 for(const c of courses)for(const l of c.lessons)if(overlaps(l.reading,id))edges.push({from:id,to:`lesson:${c.id}:${l.id}`,relation:'assigned reading',classification:'Direct Inference',basis:l.reading,url:`/study/${c.id}/${l.id}`});
 return edges;
}
export const crossReferences=[
 {from:'John 3:16',to:'Romans 5:8',kind:'Thematic comparison',basis:'Compare the passages concerning God’s love; the relationship is an editorial study aid.'},
 {from:'John 3:16',to:'1 John 4:9-10',kind:'Thematic comparison',basis:'Compare the sending of the Son and the testimony concerning love.'},
 {from:'John 3:16',to:'John 3:3',kind:'Immediate context',basis:'Both are in John 3; inspect the whole discourse.'},
 {from:'John 3:14',to:'Numbers 21:8-9',kind:'Explicit narrative allusion',basis:'John 3:14 explicitly refers to Moses lifting up the serpent.'},
 {from:'Ephesians 2:8',to:'Romans 3:24',kind:'Thematic comparison',basis:'Compare the use of grace in each argument.'},
 {from:'Genesis 1:1',to:'John 1:1-3',kind:'Thematic comparison',basis:'Compare the statements concerning the beginning and creation.'},
 {from:'Matthew 2:6',to:'Micah 5:2',kind:'Quotation comparison',basis:'Compare Matthew’s quoted prophetic wording with Micah; do not assume identical wording.'},
 {from:'Luke 22:32',to:'John 21:15-17',kind:'Thematic comparison',basis:'Compare the instructions given to Simon Peter.'},
 {from:'2 Timothy 3:16',to:'2 Peter 1:20-21',kind:'Thematic comparison',basis:'Compare the statements about Scripture and prophecy.'},
 {from:'2 Kings 18:13',to:'Isaiah 36:1',kind:'Parallel narrative',basis:'Both accounts introduce Sennacherib’s action in Hezekiah’s fourteenth year.'},
 {from:'2 Kings 18:13',to:'2 Chronicles 32:1',kind:'Parallel narrative',basis:'Compare the accounts of Sennacherib’s campaign.'}
];
export function crossReferencesFor(id:string){return crossReferences.flatMap(x=>overlaps(x.from,id)?[{...x,reference:x.to}]:overlaps(x.to,id)?[{...x,reference:x.from}]:[]);}
