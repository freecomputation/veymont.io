import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { requestState, unpack } from '../school/progress.mjs';

for (const [file, key, length] of [['places', 'vm_place', 36], ['milestones', 'vm_books', 1255]]) {
  const table = JSON.parse(readFileSync(new URL('../school/' + file + '.json', import.meta.url)));
  const width = Math.ceil(length / 4);
  const read = cookie => requestState(new Request('https://school.test/', {
    headers: cookie ? {Cookie: cookie} : {}
  }), key, table);
  test(key + ' preserves every consecutive milestone', () => {
    assert.equal(table.length, length);
    let progress = unpack('', table);
    assert.deepEqual([progress.pass, progress.first, progress.done], ['', 1, 0]);
    for (let n = 1; n <= length; n++) {
      progress = progress.with(n);
      assert.equal(progress.pass, table[n - 1]);
      const restored = unpack(progress.pass, table);
      assert.deepEqual([restored.done, restored.first, restored.has(n), restored.has(n + 1)],
        [n, n + 1, true, false]);
    }
  });
  test(key + ' records gaps, duplicates and the final lesson independently', () => {
    const original = unpack(table[0], table);
    const later = original.with(4).with(5).with(length).with(4);
    assert.equal(original.done, 1);
    assert.equal(original.has(4), false);
    const pass = 'x91' + '0'.repeat(width - 3) + (length === 36 ? '8' : '4');
    assert.equal(later.pass, pass);
    const saved = read('other_' + key + '=' + table[4] + ';  ' + key + '=' + pass + '; other=1');
    assert.deepEqual([saved.done, saved.first, saved.pass], [4, 2, pass]);
    for (let n = 1; n <= length; n++) assert.equal(saved.has(n), [1, 4, 5, length].includes(n));
    for (const n of [0, -1, 1.5, '1', NaN, undefined, length + 1]) {
      assert.equal(saved.has(n), false);
      assert.equal(saved.with(n).pass, pass);
    }
    let filled = saved.with(2).with(3);
    assert.equal(filled.first, 6);
    for (let i = 6; i < length; i++) filled = filled.with(i);
    assert.equal(filled.pass, table.at(-1));
    assert.equal(filled.first, length + 1);
    assert.equal(original.with(3).with(2).pass, table[2]);
  });
  test(key + ' rejects malformed progress and ignores invalid cookies', () => {
    const zeros = '0'.repeat(width);
    for (const bad of [null, undefined, 0, [table[0]], {}, 'none', '0'.repeat(32),
      table[0] + 'a', 'x' + zeros.slice(1), 'x' + zeros + '0', 'xA' + zeros.slice(1),
      'X' + zeros, 'x' + zeros.slice(1) + 'g', 'x' + zeros + '\n']) {
      assert.equal(unpack(bad, table), null);
    }
    if (length % 4) assert.equal(unpack('x' + zeros.slice(1) + '8', table), null);
    for (const cookie of ['', key + '=none', key + '=bogus', 'other_' + key + '=' + table[0]]) {
      assert.equal(read(cookie).pass, '');
    }
    assert.equal(read(key + '=' + table[1]).pass, table[1]);
    assert.equal(unpack('x' + zeros, table).pass, '');
    assert.equal(unpack('xf' + zeros.slice(1), table).pass, table[3]);
  });
}
