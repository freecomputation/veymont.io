// A milestone token covers the first N lessons. For gaps, each hex digit
// covers four consecutive lessons, starting with its least significant bit.
function state(table, digits) {
  const valid = n => Number.isInteger(n) && n >= 1 && n <= table.length;
  const has = n => valid(n) && Boolean(digits[(n - 1) >> 2] & (1 << ((n - 1) & 3)));
  let done = 0, first = 1;
  for (let n = 1; n <= table.length; n++) {
    if (has(n)) {
      done++;
      if (first === n) first++;
    }
  }
  const pass = first === done + 1
    ? table[done - 1] || ''
    : 'x' + digits.map(digit => digit.toString(16)).join('');
  const current = {
    done, first, has, pass,
    union(other) {
      const joined = digits.slice();
      for (let n = 1; n <= table.length; n++) {
        if (other.has(n)) joined[(n - 1) >> 2] |= 1 << ((n - 1) & 3);
      }
      return state(table, joined);
    },
    with(n) {
      if (!valid(n) || has(n)) return current;
      const next = digits.slice();
      next[(n - 1) >> 2] |= 1 << ((n - 1) & 3);
      return state(table, next);
    }
  };
  return current;
}

export function unpack(pass, table) {
  if (typeof pass !== 'string') return null;
  const width = Math.ceil(table.length / 4);
  if (pass.startsWith('x')) {
    if (pass.length !== width + 1 || !/^x[0-9a-f]+$/.test(pass)) return null;
    const digits = Array.from(pass.slice(1), c => parseInt(c, 16));
    const remainder = table.length % 4;
    if (remainder && digits[width - 1] >= 1 << remainder) return null;
    return state(table, digits);
  }
  let count = 0;
  if (pass !== '') {
    if (!/^[0-9a-f]{32}$/.test(pass)) return null;
    count = table.indexOf(pass) + 1;
    if (!count) return null;
  }
  const digits = Array(width).fill(0);
  digits.fill(15, 0, Math.floor(count / 4));
  if (count % 4) digits[Math.floor(count / 4)] = (1 << (count % 4)) - 1;
  return state(table, digits);
}

export function requestState(request, key, table) {
  const prefix = key + '=';
  const entry = request.headers.get('Cookie')?.split(/;\s*/).find(c => c.startsWith(prefix));
  return unpack(entry?.slice(prefix.length), table) ?? unpack('', table);
}
