export const teachingNotice='Veymont provides sermons and other teachers’ materials for study. Inclusion does not mean that Veymont adopts every interpretation or opinion expressed. The King James Bible remains the school’s standard; examine every teaching in the light of Scripture.';

export const guestTeachingNotice=()=>`<aside class="teaching-notice" aria-label="About guest teaching"><p>${teachingNotice}</p><a href="/standards#guest-teaching">About the collection</a></aside>`;

// Owner's catalogue exclusions. These do not inspect private student writing.
const excluded=[
 {name:'Robert Breaker',pattern:/\brobert\s+breaker\b|robertbreaker\.com|thecloudchurch\.org/i},
 {name:'Robert Potthoff',pattern:/\brobert\s+(?:g\.?\s+)?pot{1,2}h?of{1,2}\b|\bbig\s*red\s*preacher\b|\bmission\s*1611\b|mission1611\.com|rightlydividingthe1611\.com|UCYE1Ppsjf6OCR5D-Iu1EEgA/i},
 {name:'King James Bible Institute (Breaker and Potthoff)',pattern:/kingjamesbibleinstitute\.com|\bkjbi\.org\b/i}
];
export function assertTeachingSourcesAllowed(value){
 const text=JSON.stringify(value);
 for(const item of excluded)if(item.pattern.test(text))throw new Error('Excluded teaching source: '+item.name);
}
