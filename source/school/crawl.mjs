import {books, guided, closeReadings, courses, guides, themes, tutorials} from './data.mjs';
import {theatre} from './media.mjs';

const origin = 'https://veymont.io';
// Advertise root-level sitemaps so even crawlers that discover them without a
// webmaster account can use the full directory tree. Keep old map URLs working.
const archives = new Map([
  ['/sitemap-scripture.xml', '/sitemap/0.xml'],
  ['/sitemap-language.xml', '/sitemap/1.xml'],
  ['/sitemap-library.xml', '/sitemap/2.xml']
]);
const maps = [...archives.keys(), '/sitemap-school.xml'];
export function archiveMap(path, method) {
  if (method === 'GET' || method === 'HEAD') return archives.get(path);
}

// Let crawlers see noindex on private HTML, including /desk. A prefix rule for
// /desk would also hide the public /desk-tools page.
const robots = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /school/

Sitemap: ${origin}/sitemap.xml
`;

export function schoolPaths() {
  // The archive already lists shared landing pages such as /courses, /bible
  // and /watch in /sitemap/2.xml. Only the close-reading shelf is new here.
  const paths = new Set(['/close-reading','/guided/plan']);
  function addNumbered(path, count) {
    paths.add(path);
    for (let n = 1; n <= count; n++) paths.add(path + '/' + n);
  }

  addNumbered('/guided', guided.flatMap(unit => unit.lessons).length);
  for (const book of books) addNumbered('/bible/' + book.id, book.chapters);
  for (const guide of guides) {
    addNumbered('/courses/' + guide.id, guide.studies.length);
    const volume = closeReadings[guide.id];
    if (!volume) continue;
    const shelf = '/close-reading/' + guide.id;
    paths.add(shelf);
    // Include only published chapters. Part four reviews the reader's notes.
    for (const {chapter} of volume.rows) addNumbered(shelf + '/' + chapter, 3);
  }

  const lessons = courses.flatMap(course => course.lessons);
  for (let n = 1; n <= lessons.length; n++) paths.add('/lesson/' + n);
  for (const theme of themes) addNumbered('/topics/' + theme.slug, theme.lessons.length);
  for (const tutorial of tutorials) paths.add('/questions/' + tutorial.slug);

  // The public Watch index owns the list of films, guest sermons and services.
  const watch = theatre('/watch').body;
  for (const [, path] of watch.matchAll(/href="(\/watch\/(?:live\/)?[a-z0-9-]+)"/g)) {
    paths.add(path);
  }
  return [...paths];
}

function xml(root, item, paths) {
  const rows = paths.map(path => {
    const url = (origin + path).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return `  <${item}><loc>${url}</loc></${item}>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</${root}>
`;
}

// Only public, release-specific data is shared between requests.
let schoolMap;
export function crawl(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const path = new URL(request.url).pathname;
  let body, type = 'application/xml';
  if (path === '/robots.txt') {
    body = robots;
    type = 'text/plain';
  } else if (path === '/sitemap.xml') {
    body = xml('sitemapindex', 'sitemap', maps);
  } else if (path === '/sitemap-school.xml' || path === '/sitemap/school.xml') {
    body = schoolMap ??= xml('urlset', 'url', schoolPaths());
  } else {
    return null;
  }
  return new Response(request.method === 'HEAD' ? null : body, {headers: {
    'Content-Type': type + '; charset=utf-8',
    // The school changes between book releases even within the same hour.
    'Cache-Control': path==='/sitemap-school.xml'||path==='/sitemap/school.xml'?'public, no-cache':'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff'
  }});
}
