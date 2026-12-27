import { cookies } from "next/headers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { schoolDB, type SchoolDB } from "@/lib/school/database";
import { clearSessionCookie, digest, findAccount, hashPassword, secret, sessionCookie, sessionSeconds, setSessionCookie, verifyPassword } from "@/lib/school/auth";

export const dynamic = "force-dynamic";
function deviceLabel(req:Request){const agent=req.headers.get('user-agent')||'';const browser=/Edg\//.test(agent)?'Edge':/Firefox\//.test(agent)?'Firefox':/Chrome\//.test(agent)?'Chrome':/Safari\//.test(agent)?'Safari':'Browser';const device=/Android/.test(agent)?'Android':/iPhone|iPad/.test(agent)?'iOS':/Macintosh/.test(agent)?'Mac':/Windows/.test(agent)?'Windows':/Linux/.test(agent)?'Linux':'unrecorded platform';return browser+' on '+device;}
class AccountError extends Error { constructor(message: string, public status = 400) { super(message); } }
function response(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "900" } : {}) } });
}
async function readBody(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin) throw new AccountError("Please submit from Veymont.", 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) throw new AccountError("Use a JSON request.", 415);
  const reader = req.body?.getReader();
  if (!reader) throw new AccountError("A request body is required.");
  const chunks: Uint8Array[] = []; let length = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    length += value.byteLength;
    if (length > 8192) { await reader.cancel(); throw new AccountError("This request is too long.", 413); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  let value: unknown;
  try { value = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new AccountError("The request could not be read."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AccountError("The request could not be read.");
  return value as Record<string, unknown>;
}
function username(value: unknown) {
  if (typeof value !== "string" || value.length > 30 || !/^[a-z0-9_]{3,30}$/i.test(value)) throw new AccountError("Use 3–30 letters, numbers, or underscores for your username.");
  return value.toLowerCase();
}
function password(value: unknown, creating: boolean) {
  if (typeof value !== "string" || [...value].length < (creating ? 15 : 1) || value.length > 256 || [...value].length > 128)
    throw new AccountError(creating ? "Choose a password of 15–128 characters. A few unrelated words work well." : "Check your username and password.", creating ? 400 : 401);
  return value;
}
async function throttle(db: SchoolDB, req: Request, action: string, name: string) {
  const now = Date.now(), window = action === "join" ? 3600000 : 900000;
  const bucket = Math.floor(now / window), expires = (bucket + 1) * window;
  // CF-Connecting-IP is supplied by the trusted hosting edge; never use a client-supplied forwarding chain.
  const ip = req.headers.get("cf-connecting-ip") || "unknown-edge";
  const limits: [string, number][] = [[`ip:${action}:${ip}`, action === "join" ? 10 : 40]];
  if (action !== "join") limits.push([`name:${action}:${name}`, 20]);
  for (const [key, max] of limits) {
    const result = await db.prepare("INSERT INTO school_auth_limits (key,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 WHERE attempts<?")
      .bind(digest(`${bucket}:${key}`), expires, max).run();
    if (!result.meta.changes) throw new AccountError("Too many attempts. Please wait before trying again.", 429);
  }
  await db.batch([
    db.prepare("DELETE FROM school_auth_limits WHERE key IN (SELECT key FROM school_auth_limits WHERE expires_at<=? LIMIT 100)").bind(now),
    db.prepare("DELETE FROM school_sessions WHERE token_hash IN (SELECT token_hash FROM school_sessions WHERE expires_at<=? LIMIT 100)").bind(now),
  ]);
}

export async function POST(req: Request) {
  try {
    const data = await readBody(req);
    const action = data.action;
    if (!["join", "sign-in", "recover", "sign-out"].includes(String(action))) throw new AccountError("Unknown account action.");
    const db = await schoolDB();
    if (action === "sign-out") {
      const token = (await cookies()).get(sessionCookie)?.value;
      if (token) await db.prepare("DELETE FROM school_sessions WHERE token_hash=?").bind(digest(token)).run();
      await clearSessionCookie(); return response({ signedOut: true });
    }
    const name = username(data.username);
    await throttle(db, req, String(action), name);
    const pass = password(data.password, action !== "sign-in");
    if (action === "join") {
      const displayName = typeof data.displayName === "string" ? data.displayName.trim() : "";
      if (displayName.length < 2 || displayName.length > 80) throw new AccountError("Your display name must contain 2–80 characters.");
      if (await findAccount(db, name)) throw new AccountError("That username is unavailable. Choose another or sign in.", 409);
      // Existing authenticated owners can retain their records once. Never accept a legacy user ID from the client.
      const legacy = await getChatGPTUser();
      const claimed = legacy && await db.prepare("SELECT user_id FROM school_accounts WHERE user_id=?").bind(legacy.userId).first();
      const userId = legacy && !claimed ? legacy.userId : crypto.randomUUID();
      const hash = await hashPassword(pass), recoveryCode = secret(), token = secret(), now = Date.now();
      try {
        await db.batch([
          db.prepare("INSERT INTO school_accounts (user_id,username,display_name,password_hash,recovery_hash,credential_version,created_at) VALUES (?,?,?,?,?,1,?)")
            .bind(userId, name, displayName, hash, digest(recoveryCode), now),
          db.prepare("INSERT INTO school_sessions (token_hash,user_id,credential_version,expires_at) VALUES (?,?,1,?)")
            .bind(digest(token), userId, now + sessionSeconds * 1000),
        ]);
      } catch (error) {
        if (await findAccount(db, name)) throw new AccountError("That username is unavailable. Choose another or sign in.", 409);
        throw error;
      }
      await db.prepare("UPDATE school_sessions SET created_at=?,password_verified_at=?,device_label=? WHERE token_hash=?").bind(Date.now(),Date.now(),deviceLabel(req),digest(token)).run();
      await setSessionCookie(token);
      return response({ created: true, username: name, recoveryCode }, 201);
    }
    const account = await findAccount(db, name);
    if (action === "sign-in") {
      if (!await verifyPassword(pass, account?.password_hash) || !account) throw new AccountError("Check your username and password.", 401);
      const token = secret();
      // Re-check credentials inside the write so a concurrent password reset cannot create a valid old session.
      const result = await db.prepare("INSERT INTO school_sessions (token_hash,user_id,credential_version,expires_at) SELECT ?,user_id,credential_version,? FROM school_accounts WHERE user_id=? AND password_hash=? AND credential_version=?")
        .bind(digest(token), Date.now() + sessionSeconds * 1000, account.userId, account.password_hash, account.credential_version).run();
      if (!result.meta.changes) throw new AccountError("Your account changed. Please sign in again.", 401);
      const oldToken = (await cookies()).get(sessionCookie)?.value;
      if (oldToken) await db.prepare("DELETE FROM school_sessions WHERE token_hash=?").bind(digest(oldToken)).run();
      await db.prepare("UPDATE school_sessions SET created_at=?,password_verified_at=?,device_label=? WHERE token_hash=?").bind(Date.now(),Date.now(),deviceLabel(req),digest(token)).run();
      await setSessionCookie(token); return response({ signedIn: true });
    }
    const code = typeof data.recoveryCode === "string" ? data.recoveryCode.replaceAll(/\s|-/g, "").toLowerCase() : "";
    if (!/^[a-f0-9]{64}$/.test(code) || !account || digest(code) !== account.recovery_hash) throw new AccountError("Check your username and recovery code.", 401);
    const hash = await hashPassword(pass), recoveryCode = secret();
    const result = await db.prepare("UPDATE school_accounts SET password_hash=?,recovery_hash=?,credential_version=credential_version+1 WHERE user_id=? AND recovery_hash=? AND credential_version=?")
      .bind(hash, digest(recoveryCode), account.userId, account.recovery_hash, account.credential_version).run();
    if (!result.meta.changes) throw new AccountError("Check your username and recovery code.", 401);
    await db.prepare("DELETE FROM school_sessions WHERE user_id=? AND credential_version<=?").bind(account.userId, account.credential_version).run();
    await clearSessionCookie();
    return response({ recovered: true, username: name, recoveryCode });
  } catch (error) {
    if (error instanceof AccountError) return response({ error: error.message }, error.status);
    console.error("school_account_failed", error instanceof Error ? error.name : "unknown");
    return response({ error: "Your account could not be reached. Please try again." }, 503);
  }
}
