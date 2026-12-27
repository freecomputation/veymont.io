export const siteOrigin='https://veymont.io';
export const privatePaths=['/my-account','/account','/desk','/awards','/papers','/review','/administration','/admin','/editor','/lounge','/dashboard','/chat','/profile','/saved','/workspace','/workspace-settings','/chat-settings','/billing','/onboarding','/preview','/member-library','/network','/mentors','/opportunities','/intelligence','/api'];
export function privatePath(path:string){return privatePaths.some(p=>path===p||path.startsWith(p+'/'));}
export function indexable(path:string,filtered=false){return !privatePath(path)&&!filtered&&!['/sign-in','/join','/recover','/login','/register','/search'].includes(path);}
export const descriptions:Record<string,string>={
 '/':'Study Scripture for free. Follow guided courses, compare Christian traditions and keep a notebook without signing up.',
 '/study':'Return to archived lessons, examinations and research papers from your student account.',
 '/research':'Search Scripture and follow its connections to the Academy, historical Library, atlas, language references, recordings, and reviewed scholarship.',
 '/scripture':'Read the complete hosted KJV transcription as an archival and research companion to your physical Bible.',
 '/library':'Explore 216 complete historical works with stable paragraph citations, original source records, and individual rights restrictions. Archive inclusion is not endorsement.',
 '/atlas':'Explore 1,192 biblical place records with alternative locations, uncertainty labels, passage links, and an accessible place list.',
 '/encyclopedia':'Explore attributed Theographic person, group, and event assertions. Source uncertainties and proposed dates remain distinct from independent verification.',
 '/language':'Consult historical Hebrew and Greek lexical entries with source definitions, transliterations, KJV glosses, and passage morphology.',
 '/morphology':'Inspect attributed Hebrew and Greek source tokens, grammatical analyses, alternative readings, and documented KJV passage mappings.',
 '/lectures':'Browse KJV source recordings and available lectures with passage companions, original playback links, and rights records.',
 '/journal':'Read independently approved Veymont scholarship, with exact published revisions, source evidence, and editorial history.',
 '/concordance':'Find English word forms, verse counts, and first and last occurrences in the complete hosted King James Bible.',
 '/collections':'Inspect historical biblical facsimiles with source identifiers, stable image references, and rights records.',
 '/standards':'Read Veymont’s source classifications, archival coverage, scholarly review requirements, and territorial access policy.',
 '/privacy':'Learn how the browser notebook and previous student accounts store your records and how to keep a backup.',
 '/help':'Find help with Veymont accounts, recovery codes, private notes, source access, and independent editorial review.',
};
export function pageDescription(path:string){return descriptions[path]||descriptions['/'+path.split('/')[1]]||'Explore Scripture courses, historical sources and student scholarship at Veymont.';}
