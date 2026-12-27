import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { build } = await import(pathToFileURL(require.resolve('esbuild', { paths: [dirname(require.resolve('@opennextjs/cloudflare'))] })).href);
const dir = mkdtempSync(join(tmpdir(), 'veymont-security-test-'));
let sql;
const statement = (query, args = []) => ({
  bind: (...values) => statement(query, values),
  all: async () => ({ results: sql.prepare(query).all(...args), meta: { changes: 0 } }),
  first: async () => sql.prepare(query).get(...args) || null,
  run: async () => ({ results: [], meta: { changes: Number(sql.prepare(query).run(...args).changes) } }),
});
const state = globalThis.__securityTest = {
  env:{VEYMONT_STAFF_MFA_KEY:'1'.repeat(64)}, legacy: null, values: new Map(), written: [],
  cookies: { get: name => state.values.has(name) ? { value: state.values.get(name) } : undefined, set: (name, value, options) => { state.values.set(name, value); state.written.push({ name, value, options }); } },
  db: { prepare: statement, batch: async statements => { sql.exec('BEGIN'); try { const results = []; for (const s of statements) results.push(await s.run()); sql.exec('COMMIT'); return results; } catch (error) { sql.exec('ROLLBACK'); throw error; } } },
};
const bundle = await build({
  stdin: { contents: 'export * as security from \"./app/api/account/security/route.ts\"; export * as access from \"./lib/school/staff-security.ts\"; export * as mfa from \"./lib/school/mfa-crypto.ts\"; export * as account from "./app/api/account/route.ts"; export * as school from "./app/api/school/route.ts"; export * as auth from "./lib/school/auth.ts";', resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'node22',
  plugins: [{ name: 'framework-boundaries', setup(b) {
    b.onResolve({ filter: /^(server-only|next\/headers|@\/app\/chatgpt-auth)$/ }, args => ({ path: args.path, namespace: 'account-test' }));
    b.onResolve({ filter: /^(?:@\/lib\/school\/database|\.\/database)$/ }, () => ({ path: 'database', namespace: 'account-test' }));
    b.onResolve({ filter: /^@opennextjs\/cloudflare$/ }, () => ({ path: "cloudflare", namespace: "account-test" }));
    b.onLoad({ filter: /.*/, namespace: 'account-test' }, ({ path }) => ({ loader: 'js', contents: path === 'server-only' ? '' : path === 'cloudflare' ? 'export async function getCloudflareContext(){return {env:globalThis.__securityTest.env};}' : path === 'next/headers' ? 'export async function cookies(){return globalThis.__securityTest.cookies;}' : path === 'database' ? 'export async function schoolDB(){return globalThis.__securityTest.db;}' : 'export async function getChatGPTUser(){return globalThis.__securityTest.legacy;}' }));
  } }],
});
writeFileSync(join(dir, 'api.mjs'), bundle.outputFiles[0].text);
const { account, security, access, mfa } = await import(pathToFileURL(join(dir, 'api.mjs')).href);
const origin = 'https://school.example', pass = 'Four unrelated words 284!';
async function post(data, options = {}) {
  const r = await account.POST(new Request(origin + '/api/account', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', ...options.headers }, body: options.body ?? JSON.stringify(data) }));
  return { status: r.status, data: await r.json(), headers: r.headers };
}
const joinAccount = (name = 'alice', extras = {}) => post({ action: 'join', username: name, displayName: 'A Scholar', password: pass, ...extras });
beforeEach(() => {
  sql?.close(); sql = new DatabaseSync(':memory:'); sql.exec('PRAGMA foreign_keys=ON');
  for (const f of readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort()) sql.exec(readFileSync('drizzle/' + f, 'utf8'));
  delete state.env.VEYMONT_OWNER_GRANT; state.legacy = null; state.values.clear(); state.written.length = 0;
});
after(() => { sql.close(); delete globalThis.__securityTest; rmSync(dir, { recursive: true, force: true }); });


const securityPost=async(data,extraHeaders={})=>{const r=await security.POST(new Request(origin+'/api/account/security',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...extraHeaders},body:JSON.stringify({password:pass,...data})}));return {status:r.status,data:await r.json()};};
async function owner(){await joinAccount();const row=sql.prepare('SELECT * FROM school_accounts').get();sql.prepare("INSERT INTO school_reviewers(user_id,role,created_at) VALUES(?,'owner',?)").run(row.user_id,Date.now());return row;}
async function enroll(){const start=await securityPost({action:'enroll'});assert.equal(start.status,200,JSON.stringify(start.data));const code=mfa.totp(start.data.secret,Math.floor(Date.now()/30000)),done=await securityPost({action:'confirm',code});assert.equal(done.status,200,JSON.stringify(done.data));return {...start.data,...done.data,code};}
test('native staff require confirmed MFA; secrets are encrypted and codes cannot be replayed',async()=>{
 const row=await owner();assert.equal(await access.staffStepUpValid(state.db,row.user_id),false);
 assert.equal((await securityPost({action:'enroll',password:'incorrect'})).status,401);
 const factor=await enroll();assert.equal(await access.staffStepUpValid(state.db,row.user_id),true);
 const stored=sql.prepare('SELECT * FROM school_staff_factors').get();assert.notEqual(stored.secret,factor.secret);assert.ok(!stored.secret.includes(factor.secret));assert.notEqual(stored.recovery_hash,factor.recoveryCode);
 assert.equal((await securityPost({action:'verify',code:factor.code})).status,401);assert.equal((await securityPost({action:'enroll'})).status,409);
 sql.prepare('UPDATE school_sessions SET mfa_verified_at=?').run(Date.now()-600001);assert.equal(await access.staffStepUpValid(state.db,row.user_id),false);
 assert.equal((await securityPost({action:'change-password',newPassword:'Another password 394!'})).status,403);
 const next=mfa.totp(factor.secret,Math.floor(Date.now()/30000)+1);assert.equal((await securityPost({action:'verify',code:next})).status,200);assert.equal(await access.staffStepUpValid(state.db,row.user_id),true);
 sql.prepare('UPDATE school_staff_factors SET version=version+1').run();assert.equal(await access.staffStepUpValid(state.db,row.user_id),false);
});
test('pending enrollment expires; current password and staff recovery revoke every session and require reenrollment',async()=>{
 const row=await owner();const pending=await securityPost({action:'enroll'});sql.prepare('UPDATE school_staff_factors SET pending_expires=0').run();assert.equal((await securityPost({action:'confirm',code:mfa.totp(pending.data.secret,Math.floor(Date.now()/30000))})).status,409);
 const factor=await enroll();assert.equal((await securityPost({action:'recover-factor',recoveryCode:factor.recoveryCode,password:'wrong'})).status,401);
 assert.equal((await securityPost({action:'recover-factor',recoveryCode:factor.recoveryCode})).status,200);assert.equal(sql.prepare('SELECT count(*) AS n FROM school_sessions').get().n,0);
 assert.equal(await access.staffStepUpValid(state.db,row.user_id),false);await post({action:'sign-in',username:'alice',password:pass});assert.equal((await securityPost({action:'recover-factor',recoveryCode:factor.recoveryCode})).status,401);
 assert.equal(sql.prepare('SELECT active FROM school_staff_factors').get().active,0);
});
test('ordinary recovery cannot remove staff MFA and revoked or old-credential sessions have no staff access',async()=>{
 const joined=await joinAccount(),row=sql.prepare('SELECT * FROM school_accounts').get();sql.prepare("INSERT INTO school_reviewers(user_id,role,created_at) VALUES(?,'owner',?)").run(row.user_id,Date.now());await enroll();
 const savedCookie=new Map(state.values);assert.equal((await post({action:'recover',username:'alice',recoveryCode:joined.data.recoveryCode,password:'New unrelated words 829!'})).status,200);
 assert.equal(sql.prepare('SELECT active FROM school_staff_factors').get().active,1);state.values=savedCookie;assert.equal(await access.staffStepUpValid(state.db,row.user_id),false);
});
test('configured owner grant binds to account ID and creation time, preserves owners, and is consumed once',async()=>{
 const existing=await owner();await joinAccount('bob');const target=sql.prepare("SELECT * FROM school_accounts WHERE username='bob'").get();
 state.env.VEYMONT_OWNER_GRANT=JSON.stringify({id:'test-owner-grant',userId:target.user_id,createdAt:target.created_at+1});await access.applyConfiguredOwnerGrant(state.db);assert.equal(sql.prepare('SELECT count(*) AS n FROM school_reviewers').get().n,1);
 state.env.VEYMONT_OWNER_GRANT=JSON.stringify({id:'test-owner-grant',userId:target.user_id,createdAt:target.created_at});await access.applyConfiguredOwnerGrant(state.db);assert.equal(sql.prepare('SELECT role FROM school_reviewers WHERE user_id=?').get(existing.user_id).role,'owner');assert.equal(sql.prepare('SELECT role FROM school_reviewers WHERE user_id=?').get(target.user_id).role,'owner');
 sql.prepare('DELETE FROM school_reviewers WHERE user_id=?').run(target.user_id);await access.applyConfiguredOwnerGrant(state.db);assert.equal(sql.prepare('SELECT count(*) AS n FROM school_reviewers').get().n,1);
});
test('sessions, export, password change and private account deletion remain isolated',async()=>{
 await joinAccount();state.values.clear();await post({action:'sign-in',username:'alice',password:pass});const sessions=await (await security.GET()).json();assert.equal(sessions.sessions.length,2);assert.ok(sessions.sessions.every(s=>!('token_hash'in s)));assert.equal((await securityPost({action:'revoke-session',sessionId:'other-account'})).status,404);
 assert.equal((await securityPost({action:'revoke-others'})).status,200);assert.equal(sql.prepare('SELECT count(*) AS n FROM school_sessions').get().n,1);
 const exported=await securityPost({action:'export'});assert.equal(exported.status,200);assert.equal(exported.data.account.username,'alice');assert.ok(!JSON.stringify(exported.data).includes('password_hash'));
 assert.equal((await securityPost({action:'change-password',newPassword:'New unrelated password 239!'})).status,200);assert.equal(sql.prepare('SELECT count(*) AS n FROM school_sessions').get().n,0);
 assert.equal((await post({action:'sign-in',username:'alice',password:pass})).status,401);assert.equal((await post({action:'sign-in',username:'alice',password:'New unrelated password 239!'})).status,200);
 assert.equal((await securityPost({action:'delete-account',password:'New unrelated password 239!',confirmUsername:'alice'})).status,200);assert.equal(sql.prepare('SELECT count(*) AS n FROM school_accounts').get().n,0);
});
test('last owner deletion and cross-origin security writes are denied',async()=>{await owner();await enroll();assert.equal((await securityPost({action:'delete-account',confirmUsername:'alice'})).status,409);assert.equal((await securityPost({action:'revoke-others'},{Origin:'https://untrusted.test'})).status,403);});
