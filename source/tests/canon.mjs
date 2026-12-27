// Run with node tests/canon.mjs after node scripts/prepare-school.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { school } from '../.sites-runtime/school/pages.mjs';
import { books, guides, milestones, passes, tutorials } from '../.sites-runtime/school/data.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const index = JSON.parse(read('public/scripture/index.json'));
const bible = index.map(b => JSON.parse(read('public/scripture/' + b.id + '.json')));
const chapters = new Map(index.map(({ id }, i) => ['/scripture/' + id + '.json', bible[i]]));
const unlinked = html => html.replace(/<a class="citation" href="\/bible\/[^"]+">([^<]+)<\/a>/g, '$1');
const origin = 'https://school.test';
const advance = '/school/advance';
const resume = '/school/resume';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Derive the expected route sequence from the source Bible, independently of guide offsets.
const steps = index.flatMap(({ id }, i) => [
  ...bible[i].map((verses, j) => ({ book: i, route: '/courses/' + id + '/' + (j + 1), chapter: j + 1, verses })),
  { book: i, route: '/courses/' + id + '/paper' },
]);

function asset(path) {
  assert.ok(chapters.has(path), 'Unexpected asset ' + path);
  return chapters.get(path);
}

async function get(route, cookie = '', country = 'US') {
  const request = new Request(origin + route, { headers: { Cookie: cookie } });
  request.cf = { country };
  const response = await school(request, asset);
  assert.equal(response?.status, 200, route);
  assert.match(response.headers.get('cache-control'), /no-store/, route);
  if (route.startsWith('/courses/') && route.split('/').length === 4) {
    if(route.endsWith('/paper'))assert.match(response.headers.get('x-robots-tag'), /noindex/, route);
    else assert.doesNotMatch(response.headers.get('x-robots-tag')||'', /noindex/, route);
  }
  return response.text();
}

async function submit(route, data, cookie = '', expected = 200, headers = {}) {
  const request = new Request(origin + route, {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(data),
  });
  const response = await school(request, asset);
  const result = await response.json();
  assert.equal(response.status, expected, route + ' ' + JSON.stringify(data));
  assert.match(response.headers.get('cache-control'), /no-store/);
  const header = response.headers.get('set-cookie');
  if (expected !== 200) {
    assert.ok(result.error);
    assert.equal(header, null);
    return;
  }
  const pass = result.done === 0 ? 'none' : milestones[result.done - 1];
  assert.equal(header.split(';')[0], 'vm_books=' + pass);
  assert.match(header, /; Secure/);
  assert.match(header, /; SameSite=Lax/);
  assert.match(header, /; Path=\//);
  if (route === advance) assert.equal(result.pass, pass);
  return { ...result, cookie: header.split(';')[0] };
}

function checkReading({ ref, url }) {
  const m = /^(.+) (\d+):(\d+)(?:[-–](\d+))?$/.exec(ref);
  assert.ok(m, ref);
  const i = index.findIndex(b => b.name === (m[1] === 'Psalm' ? 'Psalms' : m[1]));
  const chapter = bible[i]?.[Number(m[2]) - 1];
  assert.ok(chapter?.[Number(m[3]) - 1], ref);
  const last = Number(m[4] || m[3]);
  assert.ok(last >= Number(m[3]) && last <= chapter.length, ref);
  assert.equal(url, '/bible/' + index[i].id + '/' + m[2] + '#v' + m[3]);
}

test('All 66 guides, chapter questions, studies, milestones and linked verses agree with the KJV', () => {
  assert.deepEqual(books, index);
  assert.equal(guides.length, 66);
  assert.equal(bible.flat().length, 1189);
  assert.equal(bible.flat(2).length, 31102);
  assert.equal(steps.length, 1255);
  assert.equal(milestones.length, steps.length);
  assert.equal(new Set([...milestones, ...passes]).size, milestones.length + passes.length);
  for (const stamp of milestones) assert.match(stamp, /^[a-f0-9]{32}$/);
  const prompts = new Set();
  let offset = 0;
  for (const [i, book] of index.entries()) {
    const guide = guides[i];
    assert.equal(guide.id, book.id);
    assert.equal(guide.number, i + 1);
    assert.equal(guide.offset, offset);
    assert.equal(guide.chapters, book.chapters);
    assert.equal(guide.studies.length, bible[i].length);
    assert.ok(guide.studies[0].note && guide.studies.at(-1).note,book.name);
    assert.equal(guide.units[0][0], 1);
    let prev = 0;
    for (const [first, title, lesson] of guide.units) {
      assert.ok(Number.isInteger(first) && first > prev && first <= book.chapters, book.id);
      assert.ok(title && lesson, book.id);
      prev = first;
    }
    assert.equal(guide.links.length, 2);
    for (const link of guide.links) {
      checkReading(link);
      assert.ok(link.note.trim());
    }
    for (const [j, study] of guide.studies.entries()) {
      const location = book.name + ' ' + (j + 1);
      assert.equal(study.length, bible[i][j].length, location);
      const question = study.question.trim().toLowerCase().replace(/\s+/g, ' ');
      assert.ok(question.endsWith('?'), location);
      assert.ok(!prompts.has(question), 'Repeated question at ' + location + ' ' + question);
      prompts.add(question);
      assert.ok(study.refs.length,location);
      for (const [pair,[v, target, ch, verse,last]] of study.refs.entries()) {
        assert.deepEqual(study.parallel[pair],bible[target][ch-1].slice(verse-1,last),location);
        assert.ok(bible[i][j][v - 1], location);
        assert.ok(bible[target]?.[ch - 1]?.[verse - 1], location);
        assert.ok(target !== i || ch !== j + 1, location);
      }
    }
    offset += book.chapters + 1;
  }
  assert.equal(prompts.size, 1189);
  assert.equal(offset, steps.length);
});

test('All book outlines have open links for every chapter and paper', async () => {
  const catalogue = await get('/courses');
  for (const [i, g] of guides.entries()) {
    const path = '/courses/' + g.id;
    assert.ok(catalogue.includes('href="' + path + '"'));
    const outline = await get(path);
    assert.ok(outline.includes(escape(g.intro)), path);
    assert.ok(outline.includes(escape(g.project)), path);
    for(let n=1;n<=g.chapters;n++) assert.ok(outline.includes('href="' + path + '/'+n+'"'));
    assert.ok(outline.includes('href="' + path + '/paper"'));
    const first = await get(path + '/1', '', 'GB');
    assert.doesNotMatch(first, /<p id="v\d+"/);
    if (!i) assert.match(first, /Use your own King James Bible/);
  }
  for (const tutorial of tutorials) {
    const html = await get('/questions/' + tutorial.slug);
    assert.ok(html.includes('data-writing="tutorial-' + tutorial.slug + '"'));
    for (const reading of tutorial.readings) {
      checkReading(reading);
      assert.ok(html.includes('href="' + reading.url + '"'));
    }
  }
});

test('Walk all 1,189 chapters and 66 papers in order, checking free access, text, evidence and restoration', async () => {
  let cookie = '';
  for (const [i, step] of steps.entries()) {
    const { route, verses, chapter, book } = step;
    const guide = guides[book];
    const number = i + 1;
    const next = steps[i + 1];
    if (next) {
      const direct = await get(next.route);
      assert.ok(direct.includes('data-sequence="' + (number + 1) + '"'), next.route);
      assert.match(direct, /data-progress="0"/);
    }
    const html = await get(route, cookie);
    for (const marker of [
      'data-progress="' + i + '"', 'data-sequence="' + number + '"',
      'data-writing="study-' + number + '"', 'data-words="' + (verses ? 20 : 300) + '"',
      'data-first="' + (guide.offset + 1) + '"', 'id="record-study"', 'src="/journal.js?v=',
    ]) assert.ok(html.includes(marker), route + ' missing ' + marker);
    const href = !next ? '/notebook' : verses ? next.route : '/courses/' + index[next.book].id;
    const action = html.match(/<div id="proceed"[^>]*>[\s\S]*?<a [^>]*href="([^"]+)"/);
    assert.equal(action?.[1], href, route);
    if (verses) {
      assert.ok(html.includes('id="margin"')&&html.includes('data-id="'+guide.id+'"')&&html.includes('data-chapter="'+chapter+'"'),route);
      assert.match(html,/src="\/margins\.js\?v=[a-f0-9]{16}"/);
      const study = guide.studies[chapter - 1];
      assert.ok(unlinked(html).includes(escape(study.question)), route);
      if(study.note)assert.ok(unlinked(html).includes(escape(study.note)),route);
      if(number>1){
        const id=+html.match(/data-note="study-(\d+)"/)[1];
        assert.ok(id<number&&steps[id-1].verses,route)
      }
      for(const text of study.parallel.flat())assert.ok(html.replaceAll('<b class="christ">','').replaceAll('</b>','').includes(escape(text)),route);
      assert.ok(html.includes('data-max="' + verses.length + '"'), route);
      const rendered = [...html.matchAll(/<p id="v(\d+)"><sup>(\d+)<\/sup><span>(.*?)<\/span><\/p>/gs)];
      assert.equal(rendered.length, verses.length, route);
      for (const [v, match] of rendered.entries()) {
        assert.equal(Number(match[1]), v + 1, route);
        assert.equal(Number(match[2]), v + 1, route);
        assert.equal(match[3].replace(/<b class="christ">|<\/b>/g, ''), escape(verses[v]), route + ' verse ' + (v + 1));
      }
      for (const [v, target, ch, verse] of study.refs) {
        assert.ok(html.includes('href="/bible/' + guide.id + '/' + chapter + '#v' + v + '"'), route);
        assert.ok(html.includes('href="/bible/' + index[target].id + '/' + ch + '#v' + verse + '"'), route);
      }
      await submit(advance, { number, verse: verses.length + 1 }, cookie, 400);
    } else {
      assert.ok(unlinked(html).includes(escape(guide.project)), route);
      assert.ok(html.includes('data-lengths="' + bible[book].map(c => c.length).join(',') + '"'), route);
      assert.match(html, /id="prior-notes"/);
      assert.ok((await get('/courses/' + guide.id, cookie)).includes('href="' + route + '"'));
    }
    const saved = await submit(advance, { number, verse: verses?.length ?? 0 }, cookie);
    assert.equal(saved.done, number, route);
    // Start a separate session from the saved progress code. Use its returned cookie for the next page.
    const restored = await submit(resume, { pass: saved.pass, done: number });
    assert.equal(restored.done, number, route);
    assert.equal(restored.cookie, saved.cookie);
    cookie = restored.cookie;
    if (!verses) {
      const notebook = await get('/notebook', cookie);
      assert.ok(notebook.includes((book + 1) + ' of 66 books complete.'), route);
      assert.ok(notebook.includes('href="' + (next?.route || '/notebook') + '"'), route);
      assert.match(await get(route, cookie), /id="record-study"\s+hidden/);
      assert.ok((await get('/courses/' + guide.id, cookie)).includes('Review your paper'));
    }
  }
  assert.match(await get('/', cookie), /All sixty-six books and final papers complete/);
  assert.equal((await submit(advance, { number: 1, verse: 1 }, cookie)).done, steps.length);
  await submit(advance, { number: steps.length + 1, verse: 1 }, cookie, 400);
  const reset = await submit(resume, { pass: '' }, cookie);
  assert.equal(reset.done, 0);
  assert.match(await get(steps[0].route, reset.cookie), /data-progress="0"/);
});

test('Invalid evidence, unknown progress codes and unrelated seminar cookies cannot advance a study', async () => {
  for (const verse of [undefined, 0, -1, 1.25, '1', null, 32]) {
    await submit(advance, { number: 1, verse }, '', 400);
  }
  for (const number of [undefined, 0, 0.5, '1', 1256]) {
    await submit(advance, { number, verse: 1 }, '', 400);
  }
  await submit(resume, { pass: milestones[0], done: 20 }, '', 400);
  for (const pass of ['invalid', passes[0], null, undefined]) await submit(resume, { pass }, '', 400);
  await submit(resume, { pass: milestones[0], done: 2 }, "", 400);
  for (const path of [advance, resume]) {
    await submit(path, { number: 1, verse: 1, pass: '' }, '', 403, { Origin: 'https://elsewhere.test' });
  }
  for (const cookie of ['vm_place=' + passes.at(-1), 'vm_books=' + passes.at(-1), 'vm_books=unknown']) {
    const html = await get('/courses/genesis/2', cookie);
    assert.match(html, /data-progress="0"/);
    assert.match(html, /data-sequence="2"/);
  }
});

// Exercise the shipped journal in its localStorage fallback, using the attributes
// rendered by the real route. No browser, network, or external fixture is needed.
async function writingDesk(number) {
  const step = steps[number - 1];
  const cookie = number === 1 ? '' : 'vm_books=' + milestones[number - 2];
  const html = await get(step.route, cookie);
  const local = new Map();
  const sent = [];
  const element = (tag = '') => ({
    value: '', textContent: '', focus() {}, appendChild() {},
    querySelector: () => ({ textContent: '', focus() {} }),
    getAttribute: name => tag.match(new RegExp(name + '="([^"]*)"'))?.[1] ?? null,
  });
  const nodes = new Map([...html.matchAll(/<[^<>]*\sid="([^"]+)"[^<>]*>/g)]
    .map(([tag, id]) => [id, element(tag)]));
  const work = element(html.match(/<section [^>]*data-writing="[^"]+"[^>]*>/)[0]);
  const document = {
    body: element(html.match(/<body[^>]*>/)[0]), cookie,
    getElementById: id => nodes.get(id) ?? null,
    querySelector: selector => selector === '[data-writing]' ? work : null,
    createElement: element,
  };
  const localStorage = {
    getItem: key => local.get(key) ?? null,
    setItem: (key, value) => local.set(key, value),
  };
  class XMLHttpRequest {
    open(method, path) { this.method = method; this.path = path; }
    setRequestHeader() {}
    send(data) { sent.push({ method: this.method, path: this.path, data: JSON.parse(data) }); }
  }
  runInNewContext(read('public/journal.js'), {
    localStorage, document, XMLHttpRequest, window: { addEventListener() {} },
    location: { pathname: step.route },
  });
  return {
    sent,
    note: () => JSON.parse(local.get('veymont-studies'))['study-' + number],
    attempt(text, verse) {
      nodes.get('study-text').value = text;
      nodes.get('open-question').value = 'A private question for later';
      if (nodes.has('evidence')) nodes.get('evidence').value = String(verse);
      nodes.get('record-study').onclick();
      return nodes.get('course-message').textContent;
    },
  };
}

test('The journal requires twenty words and a verse, saving the writing only on the device', async () => {
  const desk = await writingDesk(1);
  const twenty = 'My notes '.repeat(10).trim();
  assert.match(desk.attempt(twenty, '32'), /verse/i);
  assert.match(desk.attempt(twenty, '0'), /verse/i);
  assert.match(desk.attempt(twenty, ''), /verse/i);
  assert.match(desk.attempt(twenty.slice(0, -6), '1'), /20 words/);
  assert.equal(desk.sent.length, 0);
  desk.attempt(twenty, '31');
  assert.deepEqual(desk.sent, [{ method: 'POST', path: advance, data: { number: 1, verse: 31 } }]);
  assert.equal(desk.note().body, twenty);
  assert.equal(desk.note().later, 'A private question for later');
  assert.equal(desk.note().verse, '31');
});

test('The paper needs 300 words and two distinct in-range citations, even for a one-chapter book', async () => {
  const number = steps.findIndex(s => s.route === '/courses/philemon/paper') + 1;
  const desk = await writingDesk(number);
  const essay = 'study '.repeat(298);
  assert.match(desk.attempt(essay.slice(6) + '1:1 1:2'), /300 words/);
  for (const refs of ['1:1 01:01','1:1 1:1', '1:1 2:1', '1:1 1:26', '0:1 1:2', '1:0 1:2']) {
    assert.match(desk.attempt(essay + refs), /two distinct/i, refs);
  }
  assert.equal(desk.sent.length, 0);
  const paper = essay + '1:1 1:25';
  desk.attempt(paper);
  assert.equal(desk.note().body, paper);
  assert.deepEqual(desk.sent, [{ method: 'POST', path: advance, data: { number, verse: 0 } }]);
});
