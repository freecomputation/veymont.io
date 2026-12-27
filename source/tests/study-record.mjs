import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const script = readFileSync(new URL('../public/record.js', import.meta.url), 'utf8');
const key = 'veymont-record';
const noon = new Date(2026, 5, 15, 12).getTime();

function events() {
  const handlers = new Map();
  return {
    addEventListener(name, fn) {
      if (!handlers.has(name)) handlers.set(name, []);
      handlers.get(name).push(fn);
    },
    emit(name, event = {}) { for (const fn of handlers.get(name) || []) fn(event); },
  };
}

// Each tab has its own events and timers. Only localStorage is shared.
function tab(path = '/guided/1', storage = new Map(), start = noon) {
  let now = start, focused = true;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const timers = [];
  function advance(ms, suspended = false) {
    const end = now + ms;
    while (true) {
      const timer = timers.find(t => t.next <= end);
      if (!timer) break;
      now = suspended ? end : timer.next;
      timer.next = now + timer.period;
      timer.run();
    }
    now = end;
  }
  const cells = [{}, {}];
  const unit = {dataset: {unit: '5'}, querySelectorAll: () => cells};
  const elements = {'bar-guided': {max: 5}, 'bar-seminars': {max: 36}};
  const node = () => ({append() {}, appendChild() {}, setAttribute() {}});
  const window = events();
  const document = {
    ...events(), hidden: false, hasFocus: () => focused, body: {dataset: {done: '4'}},
    createElement: node,
    getElementById(id) {
      if (id === 'record-page') return path === '/my-stats' ? {querySelectorAll: () => [unit]} : null;
      return elements[id] ??= node();
    },
  };
  runInNewContext(script, {
    Date: Clock, window, document, location: {pathname: path},
    setInterval(run, period) { timers.push({run, period, next: now + period}); },
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
    },
  }, {filename: 'public/record.js'});
  const read = () => JSON.parse(storage.get(key) ?? 'null');
  return {
    advance, read, window, elements, cells,
    seconds: () => Object.values(read()?.days ?? {}).reduce((a, b) => a + b, 0),
    focus(on) { focused = on; window.emit(on ? 'focus' : 'blur'); },
    hidden(on) { document.hidden = on; document.emit('visibilitychange'); },
    attempt(n, correct, first = true, assisted = false) {
      document.emit('guided-attempt', {detail: {n, correct, first, assisted}});
    },
  };
}

test('only focused, visible time counts, including partial intervals on blur and pagehide', () => {
  const t = tab('/bible/john/10');
  t.advance(15600);
  t.focus(false);
  assert.equal(t.seconds(), 15);
  t.advance(60000);
  t.hidden(true);
  t.focus(true);
  t.advance(30000);
  assert.equal(t.seconds(), 15);
  t.hidden(false);
  t.advance(5400);
  t.window.emit('pagehide');
  assert.equal(t.seconds(), 21);
});

test('idle time stops at 90 seconds and activity starts a new interval without backfill', () => {
  const t = tab();
  t.advance(150000);
  assert.equal(t.seconds(), 90);
  t.window.emit('keydown', {key: 'never-store-input'});
  t.advance(70000);
  t.window.emit('scroll');
  t.advance(120000);
  assert.equal(t.seconds(), 90 + 70 + 90);
  assert.deepEqual(t.read(), {paused: false, recent: '', lessons: {}, days: {'2026-06-15': 250}});
});

test('a suspended timer does not credit sleep, and time splits at local midnight', () => {
  const t = tab('/courses/genesis/1', new Map(), new Date(2026, 5, 15, 23, 59, 56).getTime());
  t.advance(10000);
  assert.deepEqual(t.read().days, {'2026-06-15': 4, '2026-06-16': 6});
  t.advance(3600000, true);
  assert.equal(t.seconds(), 10);
  t.window.emit('pointerdown');
  t.advance(10000);
  assert.equal(t.seconds(), 20);
});

test('retries and walkthroughs leave the first-answer score intact across visits', () => {
  const storage = new Map();
  const t = tab('/guided/1', storage);
  t.attempt(1, false);
  t.attempt(1, false, false);
  t.attempt(1, true, false);
  t.attempt(1, true, false, true);
  t.attempt(1, true);
  const next = tab('/guided/2', storage);
  next.attempt(2, true);
  next.attempt(2, false, true, true);
  for (const invalid of [0, -1, 1.5, 10000, '2']) next.attempt(invalid, true);
  assert.deepEqual(next.read().lessons, {1: [2, 1, 2, 1], 2: [1, 1, 0, 1]});
  assert.equal(next.read().recent, '011');
  storage.set('veymont-guided', JSON.stringify({lessons: {1: 3, 2: 2}}));
  const {cells, elements} = tab('/my-stats', storage);
  assert.equal(cells[0].textContent, '1 / 5');
  assert.equal(cells[1].textContent, '2 / 3 · 67%');
  assert.equal(elements['rec-accuracy'].textContent, '67%');
  assert.equal(elements['rec-practise-link'].href,'/guided/1');
  assert.equal(elements['rec-retries'].textContent, '2');
  assert.equal(elements['rec-help'].textContent, '2');
});

test('the comparison keeps the latest twenty first answers only', () => {
  const storage = new Map();
  const t = tab('/guided/2', storage);
  t.attempt(2, true);
  for (let i = 0; i < 20; i++) {
    t.attempt(2, i >= 10);
    t.attempt(2, true, false);
  }
  assert.equal(t.read().recent, '00000000001111111111');
  const report = tab('/my-stats', storage);
  assert.match(report.elements['rec-trend'].textContent, /100%.*0%.*Up 100 percentage points/);
});

test('pause on the record page stops time and attempts in an open lesson until resumed', () => {
  const storage = new Map();
  const t = tab('/guided/1', storage);
  const report = tab('/my-stats', storage);
  const toggle = report.elements['rec-toggle'];
  t.advance(10000);
  t.attempt(1, true);
  toggle.onclick();
  t.window.emit('storage', {key});
  const paused = t.read();
  assert.equal(paused.paused, true);
  t.advance(35000);
  t.attempt(1, false);
  t.attempt(1, true, false, true);
  assert.deepEqual(t.read(), paused);
  toggle.onclick();
  t.window.emit('storage', {key});
  t.advance(5000);
  t.attempt(1, false);
  assert.equal(t.seconds(), 15);
  assert.deepEqual(t.read().lessons[1], [2, 1, 0, 0]);
});

test('untracked routes leave storage empty and malformed records are preserved', () => {
  for (const path of ['/', '/my-stats', '/guided-extra', '/about']) {
    const t = tab(path);
    t.advance(20000);
    t.attempt(1, true);
    assert.equal(t.read(), null, path);
  }
  const storage = new Map([[key, '{broken']]);
  const t = tab('/guided/1', storage);
  t.advance(30000);
  t.attempt(1, true);
  assert.equal(storage.get(key), '{broken');
  const report = tab('/my-stats', storage);
  assert.equal(report.elements['rec-toggle'].hidden, true);
  assert.match(report.elements['rec-alert'].textContent, /cannot be saved/);
});

test('daily readings and short lessons share an accuracy trend while reporting separate totals',()=>{
 const storage=new Map(),day=tab('/guided/plan/479',storage),short=tab('/guided/1',storage);
 day.attempt(5479,false);day.attempt(5479,true,false);
 short.attempt(1,true);day.attempt(5480,true,true,true);
 const {elements,cells}=tab('/my-stats',storage);
 assert.equal(elements['rec-daily-score'].textContent,'0 / 1 · 0%');
 assert.equal(cells[1].textContent,'1 / 1 · 100%');
 assert.equal(elements['rec-accuracy'].textContent,'50%');
 assert.equal(elements['rec-asked'].textContent,'2');
 assert.equal(elements['rec-help'].textContent,'1');
 assert.equal(elements['rec-retries'].textContent,'1');
 assert.equal(day.read().recent,'01');
});
