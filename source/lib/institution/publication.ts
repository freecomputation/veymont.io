import type {Resource} from './types';
// Only explicitly worldwide-cleared archival payloads are served publicly here.
// Region-limited grants remain withheld until a trusted territory gate is configured.
export function publicResource(r:Resource):Resource{return r.rights.status==='cleared'&&r.rights.territories.includes('WORLD')?r:{...r,pages:r.pages.map(p=>({...p,text:'',scanAsset:undefined})),transcript:[],assets:[]};}
