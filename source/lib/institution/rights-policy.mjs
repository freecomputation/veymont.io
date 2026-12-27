/** Edge boundary for acquired archival payloads. Country is platform cf metadata only. */
export function canonicalResearchPath(path){
 let value=path;for(let i=0;i<3;i++){try{const next=decodeURIComponent(value);if(next===value)break;value=next;}catch{return null;}}
 if(value.includes('\\')||value.includes('\0'))return null;
 return new URL(value,'https://veymont.io').pathname;
}
export function archiveRestriction(path,country,hasQuery=false){
 const raw=canonicalResearchPath(path),p=raw?.replace(/\.json\.gz$/,'.json');if(!p)return 'Invalid archive path.';
 if(/^\/research\/(library|facsimiles)\//.test(p)&&!/^\/research\/(library|facsimiles)\/(catalogue\.json|manifest\.json|citations-\d{2}\.json|README\.md)$/.test(p)&&country!=='US')return 'This archival payload is cleared for U.S. requests. The public catalogue links to the original provider and its access terms.';
 if(country==='GB'&&(
  (p==='/scripture'||p.startsWith('/scripture/')&&!/^\/scripture\/(index\.json|SOURCE\.md)$/.test(p))||
  p==='/search'||p==='/cross-references'||p.startsWith('/api/v1/verses')||p==='/api/v1/search'||p.startsWith('/api/v1/graph')||p.startsWith('/api/v1/cross-references')||(p==='/research'&&hasQuery)
 ))return 'The complete Authorized Version text archive is withheld for U.K. requests pending Crown-rights permission. The Academy, catalogue metadata and other research collections remain available.';
 return null;
}
