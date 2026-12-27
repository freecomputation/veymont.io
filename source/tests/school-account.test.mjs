import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { studyReturnPath } from '../lib/school/return-path.ts';

const require = createRequire(import.meta.url);
const { build } = await import(pathToFileURL(require.resolve('esbuild', { paths: [dirname(require.resolve('@opennextjs/cloudflare'))] })).href);
const dir = mkdtempSync(join(tmpdir(), 'veymont-account-test-'));
let sql;
const statement = (query, args = []) => ({
  bind: (...values) => statement(query, values),
  all: async () => ({ results: sql.prepare(query).all(...args), meta: { changes: 0 } }),
  first: async () => sql.prepare(query).get(...args) || null,
  run: async () => ({ results: [], meta: { changes: Number(sql.prepare(query).run(...args).changes) } }),
});
const state = globalThis.__accountTest = {
  legacy: null, values: new Map(), written: [],
  cookies: { get: name => state.values.has(name) ? { value: state.values.get(name) } : undefined, set: (name, value, options) => { state.values.set(name, value); state.written.push({ name, value, options }); } },
  db: { prepare: statement, batch: async statements => { sql.exec('BEGIN'); try { const results = []; for (const s of statements) results.push(await s.run()); sql.exec('COMMIT'); return results; } catch (error) { sql.exec('ROLLBACK'); throw error; } } },
};
const bundle = await build({
  stdin: { contents: 'export * as account from "./app/api/account/route.ts"; export * as school from "./app/api/school/route.ts"; export * as auth from "./lib/school/auth.ts";', resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'node22',
  plugins: [{ name: 'framework-boundaries', setup(b) {
    b.onResolve({ filter: /^(server-only|next\/headers|@\/app\/chatgpt-auth)$/ }, args => ({ path: args.path, namespace: 'account-test' }));
    b.onResolve({ filter: /^(?:@\/lib\/school\/database|\.\/database)$/ }, () => ({ path: 'database', namespace: 'account-test' }));
    b.onResolve({ filter: /^@opennextjs\/cloudflare$/ }, () => ({ path: "cloudflare", namespace: "account-test" }));
    b.onLoad({ filter: /.*/, namespace: 'account-test' }, ({ path }) => ({ loader: 'js', contents: path === 'server-only' ? '' : path === 'cloudflare' ? 'export async function getCloudflareContext(){return {env:{}};}' : path === 'next/headers' ? 'export async function cookies(){return globalThis.__accountTest.cookies;}' : path === 'database' ? 'export async function schoolDB(){return globalThis.__accountTest.db;}' : 'export async function getChatGPTUser(){return globalThis.__accountTest.legacy;}' }));
  } }],
});
writeFileSync(join(dir, 'api.mjs'), bundle.outputFiles[0].text);
const { account, school, auth } = await import(pathToFileURL(join(dir, 'api.mjs')).href);
const origin = 'https://school.example', pass = 'Four unrelated words 284!';
async function post(data, options = {}) {
  const r = await account.POST(new Request(origin + '/api/account', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', ...options.headers }, body: options.body ?? JSON.stringify(data) }));
  return { status: r.status, data: await r.json(), headers: r.headers };
}
const joinAccount = (name = 'alice', extras = {}) => post({ action: 'join', username: name, displayName: 'A Scholar', password: pass, ...extras });
beforeEach(() => {
  sql?.close(); sql = new DatabaseSync(':memory:'); sql.exec('PRAGMA foreign_keys=ON');
  for (const f of readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort()) sql.exec(readFileSync('drizzle/' + f, 'utf8'));
  state.legacy = null; state.values.clear(); state.written.length = 0;
});
after(() => { sql.close(); delete globalThis.__accountTest; rmSync(dir, { recursive: true, force: true }); });

test('a native account saves study without ChatGPT; credentials are hashed and cookie flags are enforced', async () => {
  const result = await joinAccount('ALICE', { userId: 'someone-elses-record' });
  assert.equal(result.status, 201); assert.equal(result.data.username, 'alice');
  assert.match(result.data.recoveryCode, /^[a-f0-9]{64}$/);
  const row = sql.prepare('SELECT * FROM school_accounts').get();
  assert.notEqual(row.user_id, 'someone-elses-record'); assert.match(row.password_hash, /^scrypt-v1\$/);
  assert.notEqual(row.password_hash, pass); assert.equal(row.recovery_hash, auth.digest(result.data.recoveryCode));
  const cookie = state.written.at(-1), token = cookie.value;
  assert.equal(cookie.name, '__Host-veymont_session');
  assert.deepEqual(cookie.options, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 2592000 });
  assert.equal(sql.prepare('SELECT token_hash FROM school_sessions').get().token_hash, auth.digest(token));
  assert.equal((await auth.getSchoolUser()).username, 'alice');
  const note = await school.POST(new Request(origin + '/api/school', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'note', course: 'first-principles', lesson: 'the-word-of-god', note: 'My separate study note.' }) }));
  assert.equal(note.status, 200);
  state.values.clear(); await joinAccount('bob');
  assert.equal((await (await school.GET(new Request(origin + '/api/school?kind=record'))).json()).progress.length, 0);
  state.values.set(auth.sessionCookie, token);
  assert.equal((await (await school.GET(new Request(origin + '/api/school?kind=record'))).json()).progress[0].note, 'My separate study note.');
});
test('sign-in is case-insensitive, returns generic failures, rotates tokens, and sign-out revokes them', async () => {
  await joinAccount(); const first = state.values.get(auth.sessionCookie);
  const wrong = await post({ action: 'sign-in', username: 'alice', password: 'incorrect password' });
  const unknown = await post({ action: 'sign-in', username: 'unknown', password: 'incorrect password' });
  assert.equal(wrong.status, 401); assert.deepEqual(wrong.data, unknown.data);
  assert.equal((await post({ action: 'sign-in', username: 'ALICE', password: pass })).status, 200);
  const second = state.values.get(auth.sessionCookie); assert.notEqual(first, second);
  state.values.set(auth.sessionCookie, first); assert.equal(await auth.getSchoolUser(), null);
  state.values.set(auth.sessionCookie, second);
  assert.equal((await post({ action: 'sign-out' })).status, 200);
  state.values.set(auth.sessionCookie, second); assert.equal(await auth.getSchoolUser(), null);
  assert.equal(state.written.at(-1).options.maxAge, 0);
});
test('recovery is single-use, rotates the code, and revokes every device and previous password', async () => {
  const created = await joinAccount(), first = state.values.get(auth.sessionCookie);
  state.values.clear(); await post({ action: 'sign-in', username: 'alice', password: pass });
  const second = state.values.get(auth.sessionCookie), newPass = 'Another set of words 973!';
  const input = { action: 'recover', username: 'alice', password: newPass, recoveryCode: created.data.recoveryCode };
  const recovered = await post(input); assert.equal(recovered.status, 200);
  assert.notEqual(recovered.data.recoveryCode, created.data.recoveryCode);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM school_sessions').get().n, 0);
  for (const token of [first, second]) { state.values.set(auth.sessionCookie, token); assert.equal(await auth.getSchoolUser(), null); }
  assert.equal((await post(input)).status, 401);
  assert.equal((await post({ action: 'sign-in', username: 'alice', password: pass })).status, 401);
  assert.equal((await post({ action: 'sign-in', username: 'alice', password: newPass })).status, 200);
});
test('cross-origin requests, invalid bodies, short passwords, duplicate names, and repeated guesses are rejected', async () => {
  assert.equal((await joinAccount('alice', { password: 'short' })).status, 400);
  assert.equal((await post({ action: 'join' }, { headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await post({}, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await post({}, { body: 'x'.repeat(9000) })).status, 413);
  assert.equal((await post({}, { body: '{' })).status, 400);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM school_accounts').get().n, 0);
  await joinAccount(); assert.equal((await joinAccount('ALICE')).status, 409);
  for (let n = 0; n < 20; n++) assert.equal((await post({ action: 'sign-in', username: 'alice', password: 'incorrect password' })).status, 401);
  const throttled = await post({ action: 'sign-in', username: 'alice', password: pass });
  assert.equal(throttled.status, 429); assert.ok(throttled.headers.has('Retry-After'));
});
test('expired and outdated sessions cannot read records; legacy records can be claimed only from trusted identity', async () => {
  state.legacy = { userId: 'legacy-owner', email: 'owner@example.test' };
  sql.prepare('INSERT INTO school_progress(user_id,lesson_id,note) VALUES (?,?,?)').run('legacy-owner', 'first-principles/the-word-of-god', 'Existing notebook');
  await joinAccount(); assert.equal((await auth.getSchoolUser()).userId, 'legacy-owner');
  await joinAccount('bob'); assert.notEqual((await auth.getSchoolUser()).userId, 'legacy-owner');
  sql.prepare('UPDATE school_sessions SET expires_at=?').run(Date.now() - 1);
  assert.equal(await auth.getSchoolUser(), null);
  assert.equal((await school.GET(new Request(origin + '/api/school?kind=record'))).status, 401);
  state.values.clear(); await post({ action: 'sign-in', username: 'alice', password: pass });
  sql.prepare('UPDATE school_accounts SET credential_version=credential_version+1 WHERE username=?').run('alice');
  assert.equal(await auth.getSchoolUser(), null);
});
test('study return paths cannot redirect to other sites or authentication endpoints', () => {
  assert.equal(studyReturnPath('/study/first-principles?lesson=1'), '/study/first-principles?lesson=1');
  assert.equal(studyReturnPath('/administration?tab=Lounge%20posts'), '/administration?tab=Lounge%20posts');
  assert.equal(studyReturnPath('/lounge'), '/lounge');
  for (const value of ['https://evil.example', '//evil.example', '/\\evil.example', '/api/account', '/signin-with-chatgpt', '/callback']) assert.equal(studyReturnPath(value), '/awards');
});


test('research return destinations remain local and preserve their filters',()=>{assert.equal(studyReturnPath('/desk'),'/desk');assert.equal(studyReturnPath('/library?q=Spurgeon'),'/library?q=Spurgeon');assert.equal(studyReturnPath('//untrusted.test/desk'),'/awards');});
