// Run after scripts/prepare-school.mjs, using exactly the data served by the school worker.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {archiveMap, crawl, schoolPaths} from '../.sites-runtime/school/crawl.mjs';
import {school} from '../.sites-runtime/school/pages.mjs';
import desk from '../.sites-runtime/school/desk.mjs';
import {books, guided, closeReadings, courses, films, milestones, passes, themes, tutorials} from '../.sites-runtime/school/data.mjs';

const origin = 'https://veymont.io';
const shared = ['/', '/about', '/courses', '/topics', '/watch', '/music', '/seminars', '/questions', '/bible', '/library', '/help', '/desk-tools'];
const archiveMaps = ['/sitemap-scripture.xml', '/sitemap-language.xml', '/sitemap-library.xml'];
const schoolMap = '/sitemap-school.xml';
const paths = schoolPaths();
const listed = new Set(paths);
const assets = new Map();

function asset(path) {
  if (!assets.has(path)) {
    const base = path.startsWith('/scripture/') ? '../public' : '../.sites-runtime';
    assets.set(path, JSON.parse(readFileSync(new URL(base + path, import.meta.url), 'utf8')));
  }
  return assets.get(path);
}

// Preview hosts, referral parameters and browser cookies must never define public URLs.
function request(path, options = {}) {
  const req = new Request('https://school.example' + path, options);
  req.cf = {country: 'US'};
  return req;
}

async function page(path, cookie = '') {
  const req = request(path, {headers: {Cookie: cookie}});
  const res = await (new URL(req.url).pathname === '/desk-tools' ? desk.fetch(req) : school(req, asset));
  assert.equal(res?.status, 200, path);
  assert.match(res.headers.get('content-type'), /^text\/html/i, path);
  const html = await res.text();
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  assert.ok(head, path + ' needs a head');
  return {head, html, headers: res.headers};
}

function locations(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
}

test('robots advertises the sitemap index and permits crawlers to see HTML indexing directives', async () => {
  const files = new Map();
  for (const path of ['/robots.txt', '/sitemap.xml', schoolMap]) {
    const get = crawl(request(path));
    const head = crawl(request(path, {method: 'HEAD'}));
    assert.equal(get.status, 200, path);
    assert.equal(head.status, get.status, path);
    assert.equal(head.body, null, path);
    assert.deepEqual([...head.headers], [...get.headers], path);
    assert.match(get.headers.get('content-type'), path.endsWith('.txt') ? /^text\/plain/ : /^application\/xml/);
    assert.equal(get.headers.get('set-cookie'), null);
    assert.equal(crawl(request(path, {method: 'POST'})), null);
    files.set(path, await get.text());
    const served = await school(request(path), asset);
    assert.equal(served?.status, 200, path + ' missing from worker');
    assert.equal(await served.text(), files.get(path), path);
  }
  const robots = files.get('/robots.txt');
  assert.match(robots, /^User-agent:\s*\*$/im);
  assert.match(robots, /^Sitemap: https:\/\/veymont\.io\/sitemap\.xml$/im);
  for (const [, prefix] of robots.matchAll(/^Disallow:[ \t]*(\S+)/gim)) {
    for (const path of [...shared, ...paths, '/notebook', '/sermons']) {
      assert.ok(!path.startsWith(prefix), 'robots blocks ' + path);
    }
  }
  const index = files.get('/sitemap.xml');
  assert.match(index, /<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.deepEqual(locations(index).sort(), [...archiveMaps, schoolMap].map(path => origin + path).sort());
  for (const path of [...archiveMaps, '/', '/notebook']) assert.equal(crawl(request(path)), null, path);
  archiveMaps.forEach((url, i) => {
    for (const method of ['GET', 'HEAD']) assert.equal(archiveMap(url, method), '/sitemap/' + i + '.xml');
    assert.equal(archiveMap(url, 'POST'), undefined);
  });
  const sitemap = files.get(schoolMap);
  for (const p of [schoolMap,'/sitemap/school.xml']) {
    for (const method of ['GET','HEAD']) assert.equal(crawl(request(p,{method})).headers.get('cache-control'),'public, no-cache');
  }
  assert.equal(await crawl(request('/sitemap/school.xml')).text(), sitemap);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.deepEqual(locations(sitemap), paths.map(path => origin + path));
  assert.equal(listed.size, paths.length);
  assert.ok(paths.length <= 50000 && Buffer.byteLength(sitemap) <= 50 * 1024 * 1024);
});

test('every published school route is present exactly once, leaving the archive landing pages in their existing map', async () => {
  const expected = new Set(['/close-reading','/guided','/guided/plan']);
  guided.flatMap(unit=>unit.lessons).forEach((_,i)=>expected.add('/guided/'+(i+1)));
  for (const book of books) {
    for (const base of ['/courses/', '/bible/']) {
      expected.add(base + book.id);
      for (let c = 1; c <= book.chapters; c++) expected.add(base + book.id + '/' + c);
    }
  }
  for (const [id, volume] of Object.entries(closeReadings)) {
    const shelf = '/close-reading/' + id;
    expected.add(shelf);
    for (const {chapter} of volume.rows) {
      for (const suffix of ['', '/1', '/2', '/3']) expected.add(shelf + '/' + chapter + suffix);
    }
  }
  courses.flatMap(c => c.lessons).forEach((_, i) => expected.add('/lesson/' + (i + 1)));
  for (const theme of themes) {
    const course = '/topics/' + theme.slug;
    expected.add(course);
    theme.lessons.forEach((_, i) => expected.add(course + '/' + (i + 1)));
  }
  for (const tutorial of tutorials) expected.add('/questions/' + tutorial.slug);
  const {html} = await page('/watch');
  for (const [, url] of html.matchAll(/href="(\/watch\/[^"#?]+)"/g)) expected.add(url);
  for (const path of expected) assert.ok(listed.has(path), 'missing ' + path);
  for (const path of listed) assert.ok(expected.has(path), 'unexpected ' + path);
});

function tags(head, type) {
  return [...head.matchAll(new RegExp('<' + type + '\\b[^>]*>', 'gi'))].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])));
}

function values(head, path) {
  const links = tags(head, 'link').filter(tag => tag.rel === 'canonical');
  assert.deepEqual(links.map(tag => tag.href), [origin + path], path + ' canonical');
  const meta = tags(head, 'meta');
  return name => {
    const hits = meta.filter(tag => tag.name === name || tag.property === name);
    assert.equal(hits.length, 1, path + ' ' + name);
    assert.ok(hits[0].content?.trim(), path + ' empty ' + name);
    return hits[0].content.trim();
  };
}

function checkGraph(head, path) {
  const scripts = [...head.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length, 1, path + ' JSON-LD');
  const graph = JSON.parse(scripts[0][1]);
  assert.match(graph['@context'], /^https:\/\/schema\.org\/?$/, path);
  assert.ok(Array.isArray(graph['@graph']), path + ' needs a JSON-LD graph');
  const pageNode = graph['@graph'].find(node => [node['@type']].flat().some(type => /Page$/.test(type)));
  assert.ok(pageNode, path + ' needs a page in the graph');
  assert.equal(pageNode.url, origin + path, path + ' JSON-LD page URL');
}

test('all school sitemap entries and shared landing pages have unique public metadata', async () => {
  const titles = new Map(), descriptions = new Map();
  const duplicates = [];
  for (const path of [...shared, ...paths]) {
    const {head, headers} = await page(path);
    assert.doesNotMatch(headers.get('x-robots-tag') || '', /noindex|none/i, path);
    const value = values(head, path);
    assert.doesNotMatch(value('robots'), /\b(?:noindex|none)\b/i, path);
    const titlesFound = [...head.matchAll(/<title>([^<]+)<\/title>/gi)];
    assert.equal(titlesFound.length, 1, path + ' title');
    const title = titlesFound[0][1].trim();
    const description = value('description');
    assert.ok(title.replace(/Veymont/gi, '').match(/[a-z]{2}/i), path + ' needs a subject');
    assert.ok(description.split(/\s+/).length >= 5, path + ' needs a useful description');
    assert.doesNotMatch(title + ' ' + description, /\bundefined\b|\[object Object\]|school\.example/i, path);
    for (const [key, seen, text] of [['title', titles, title], ['description', descriptions, description]]) {
      const normalized = text.toLowerCase().replace(/\s+/g, ' ');
      if (seen.has(normalized)) duplicates.push(key + ' repeated on ' + seen.get(normalized) + ' and ' + path);
      seen.set(normalized, path);
    }
    assert.equal(value('og:site_name'), 'Veymont', path);
    assert.equal(value('og:url'), origin + path, path);
    assert.equal(value('og:title'), title, path);
    assert.equal(value('og:description'), description, path);
    assert.match(value('og:image'), /^https:\/\/veymont\.io\//, path);
    assert.match(value('twitter:card'), /^summary(?:_large_image)?$/, path);
    assert.equal(value('twitter:title'), title, path);
    assert.equal(value('twitter:description'), description, path);
    assert.equal(value('twitter:image'), value('og:image'), path);
    assert.equal(value('twitter:image:alt'), value('og:image:alt'), path);
    value('og:type');
    checkGraph(head, path);
  }
  assert.equal(duplicates.length, 0, duplicates.slice(0, 12).join('\n'));
});

test('personal work is excluded from discovery and browser progress cannot change the public head', async () => {
  for (const path of ['/my-study', '/my-stats', '/notebook', '/sermons', '/courses/genesis/paper', '/close-reading/genesis/1/4']) {
    const {head, headers} = await page(path);
    assert.ok(!listed.has(path), path);
    assert.match(headers.get('cache-control'), /no-store/i, path);
    assert.match((headers.get('x-robots-tag') || '') + ' ' + (tags(head, 'meta').find(t => t.name === 'robots')?.content || ''), /\bnoindex\b/i, path);
  }
  const cookie = 'vm_books=' + milestones[6] + '; vm_place=' + passes[1];
  for (const path of ['/', '/courses', '/library', '/seminars', '/courses/genesis/1', '/bible/genesis/1', '/lesson/1', '/close-reading/genesis/1/1', '/desk-tools']) {
    const fresh = await page(path);
    const returning = await page(path, cookie);
    if (path !== '/desk-tools') {
      assert.match(returning.html, /<body\b[^>]*data-progress="7"/, path);
      assert.match(returning.html, /<body\b[^>]*data-done="2"/, path);
    }
    assert.equal(returning.head, fresh.head, path + ' exposed progress in metadata');
    const tracked = await page(path + '?utm_source=private-marker&utm_campaign=personal-notes', cookie);
    values(tracked.head, path);
    assert.doesNotMatch(tracked.head, /private-marker|personal-notes|utm_source|utm_campaign/i, path);
    assert.ok(!tracked.head.includes(milestones[6]) && !tracked.head.includes(passes[1]), path);
  }
});

test('archive URLs pass through and regional access notices stay out of search', async () => {
  const redirect = await school(request('/study'), asset);
  assert.ok([301, 308].includes(redirect.status));
  assert.equal(new URL(redirect.headers.get('location')).pathname, '/courses');
  for (const path of [...archiveMaps, '/study?archive=1', '/library?catalogue=1', '/library?subject=history']) {
    assert.equal(await school(request(path), asset), null, path);
  }
  for (const path of ['/bible/genesis/1', ...films.map(f => '/watch/' + f.slug)]) {
    const req = request(path);
    req.cf.country = 'GB';
    const res = await school(req, asset);
    assert.match(res.headers.get('x-robots-tag'), /\bnoindex\b/i, path);
    assert.doesNotMatch(await res.text(), /application\/ld\+json/i, path);
  }
});
