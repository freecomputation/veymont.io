export const claimClasses=['Scripture Text','Direct Inference','Historical Fact','Primary-Source Attested','Scholarly Reconstruction','Veymont Interpretation','Disputed Question'] as const;
export type ClaimClass=typeof claimClasses[number];
export const resourceKinds=['dictionary','person','place','event','doctrine','work','collection','history','language','lecture','church','society'] as const;
export type ResourceKind=typeof resourceKinds[number];
export const labels=['Historical Source','Reference Work','Veymont Recommended','Archived for Research','Contains Views Veymont Does Not Endorse'] as const;
export type Source={title:string;url:string;locator:string};
export type Claim={id:string;text:string;classification:ClaimClass;references:string[];sources:Source[]};
export type Resource={id:string;kind:ResourceKind;slug:string;title:string;summary:string;claims:Claim[];references:string[];related:string[];sources:Source[];label:typeof labels[number];rights:{status:'link-only'|'cleared'|'pending';territories:string[];basis:string;sourceUrl:string};details:{author?:string;year?:string;publisher?:string;isbn?:string;edition?:string;pronunciation?:string;grammar?:string;forms?:string[];strongs?:string;lemma?:string;transliteration?:string;morphology?:string;latitude?:number;longitude?:number;certainty?:'known'|'probable'|'disputed';dateLabel?:string;sortYear?:number;region?:string;kjvUse?:string;serviceTimes?:string;livestream?:string;doctrinalStatement?:string;verifiedAt?:string;verificationBasis?:string;duration?:number;room?:string;startsAt?:string;host?:string};pages:{id:string;label:string;text:string;scanAsset?:string;sourceUrl?:string}[];transcript:{id:string;start:number;end:number;text:string;references:string[]}[];assets:{id:string;label:string}[]};
export type StoredResource={id:string;kind:ResourceKind;slug:string;draft:string;published:string|null;revision:number;published_revision:number|null;author_id:string;review_note:string;updated_at:number};
export type GraphEdge={from:string;to:string;relation:string;classification:ClaimClass;basis:string;url?:string};
export const institutionSections=[
 {href:'/research',title:'Research desk',description:'Begin with a passage or question. Follow the evidence.'},
 {href:'/scripture/index',title:'Scripture index',description:'Permanent research pages for every KJV verse.'},
 {href:'/search',title:'Scripture search',description:'Phrases, Boolean operators, proximity, and passage statistics.'},
 {href:'/concordance',title:'Concordance',description:'Every English form, its frequency, and its occurrences.'},
 {href:'/dictionary',title:'KJV English dictionary',description:'Read older English in its scriptural setting.'},
 {href:'/encyclopedia',title:'People, places & events',description:'Trace the people and settings of the biblical record.'},
 {href:'/atlas',title:'Atlas & chronology',description:'Examine locations, journeys, and qualified dates.'},
 {href:'/museum',title:'KJV history museum',description:'Translation history, editions, and primary evidence.'},
 {href:'/language',title:'Hebrew & Greek laboratory',description:'Historical linguistic reference with explicit methodology.'},
 {href:'/library',title:'Library',description:'Works, facsimiles, and clearly labelled source collections.'},
 {href:'/collections',title:'Primary sources',description:'Read the source, cite the page, inspect the scan.'},
 {href:'/journal',title:'Journal & Press',description:'Audited scholarship, issues, and archival editions.'},
 {href:'/lectures',title:'Lectures & audio',description:'Recordings and passage-linked searchable transcripts.'},
 {href:'/desk',title:'My study desk',description:'Private notes, saved sources, bibliography, and reading history.'},
 {href:'/societies',title:'Reading rooms & societies',description:'Gather around a book, passage, or field of study.'},
 {href:'/directory',title:'Church & study-group directory',description:'Reported facts with sources and verification dates.'},
 {href:'/standards',title:'Evidence & editorial standards',description:'Understand claim classes, review, and rights records.'},
 {href:'/errata',title:'Errata ledger',description:'Public corrections, their evidence, and their history.'},
 {href:'/developers',title:'Public API & citations',description:'Stable identifiers, references, and reusable metadata.'},
 {href:'/research/milestones',title:'Research milestones',description:'Prepare a substantial paper when the study calls for one.'}
];
export const resourcePath=(r:Pick<Resource,'kind'|'slug'>)=>`/resources/${r.kind}/${r.slug}`;
