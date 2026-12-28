// Entire historical entries are withheld pending KJV editorial review.
// Evidence and distinctions are recorded in docs/editorial/KJV-LEXICAL-REVIEW.md.
// Keep the imported source files intact; never silently rewrite their claims.
export const heldLexemes = new Set([
 'G1728', 'G2581', 'G4481',
 'H32', 'H210', 'H381', 'H726', 'H1175', 'H1420', 'H1454', 'H1689',
 'H1721', 'H1758', 'H2079', 'H2126', 'H3102', 'H3197', 'H3614',
 'H3676', 'H3860', 'H3902', 'H3903', 'H5307', 'H5324', 'H5683',
 'H6030', 'H6031', 'H6119', 'H6120', 'H6209', 'H6636', 'H6888',
 'H7235', 'H7384', 'H7417', 'H7489', 'H7650', 'H7663', 'H7665',
 'H7794', 'H7891', 'H7904', 'H8003', 'H8284', 'H8309',
]);

export function lexemeAllowed(id) {
 if (typeof id !== 'string') return false;
 const key = id.trim().toUpperCase().replace(/^([GH])0+(?=\d)/, '$1');
 return /^[GH]\d+$/.test(key) && !heldLexemes.has(key);
}

export function curateLexicon(entries) {
 return Object.fromEntries(Object.entries(entries).filter(([id]) => lexemeAllowed(id)));
}
