import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { schoolDB, type SchoolDB } from "./database";

export const sessionCookie = "__Host-veymont_session";
export const sessionSeconds = 30 * 24 * 60 * 60;
export type SchoolUser = { userId: string; username: string; displayName: string };
export type Account = SchoolUser & { password_hash: string; recovery_hash: string; credential_version: number };
const parameters = { N: 16384, r: 8, p: 5, maxmem: 32 * 1024 * 1024 };
const dummyHash = `scrypt-v1$${"00".repeat(16)}$${"00".repeat(32)}`;

export function digest(value: string) { return createHash("sha256").update(value).digest("hex"); }
export function secret() { return randomBytes(32).toString("hex"); }
function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 32, parameters, (error, key) => error ? reject(error) : resolve(key)));
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt-v1$${salt.toString("hex")}$${(await derive(password, salt)).toString("hex")}`;
}
export async function verifyPassword(password: string, stored?: string) {
  const encoded = stored || dummyHash;
  if (!/^scrypt-v1\$[a-f0-9]{32}\$[a-f0-9]{64}$/.test(encoded)) return false;
  const [, salt, expected] = encoded.split("$");
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && !!stored;
}
export async function findAccount(db: SchoolDB, username: string) {
  return db.prepare("SELECT user_id AS userId, username, display_name AS displayName, password_hash, recovery_hash, credential_version FROM school_accounts WHERE username=?")
    .bind(username).first<Account>();
}
export async function getSchoolUser(): Promise<SchoolUser | null> {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const db = await schoolDB();
  return db.prepare("SELECT a.user_id AS userId,a.username,a.display_name AS displayName FROM school_sessions s JOIN school_accounts a ON a.user_id=s.user_id AND a.credential_version=s.credential_version WHERE s.token_hash=? AND s.expires_at>?")
    .bind(digest(token), Date.now()).first<SchoolUser>();
}
export async function setSessionCookie(token: string) {
  (await cookies()).set(sessionCookie, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: sessionSeconds });
}
export async function clearSessionCookie() {
  (await cookies()).set(sessionCookie, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}
