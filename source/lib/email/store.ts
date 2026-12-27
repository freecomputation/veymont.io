import { createHash, randomUUID } from "node:crypto";
import { transaction, type SqlClient } from "../database/sql.ts";
import type { Actor } from "../admissions/store.ts";
import { AdmissionError } from "../admissions/validation.ts";
import { emailConfiguration, emailAddress, type EmailConfiguration } from "./config.ts";
import { decryptPayload, emailPayload, encryptPayload, type EmailKind } from "./payload.ts";
import { EmailProviderError, type EmailProvider } from "./provider.ts";
type Message = { kind: EmailKind; userId: string; targetId: string; recipient: string; token?: string; expiresAt?: Date };

// Called inside the admission transaction; queuing failure rolls that transaction
// back. Non-allowlisted staging recipients are deliberately not queued.
export async function enqueueEmail(db: SqlClient, message: Message, configuration = emailConfiguration()) {
  if (!configuration || !configuration.recipients.includes(emailAddress(message.recipient) || "")) return false;
  const id = randomUUID(), payload = emailPayload(message.kind, message.recipient, configuration, message.token, message.expiresAt);
  await db.query(`INSERT INTO email_outbox(id,event_key,kind,user_id,target_id,payload)
    VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`, [id, `${message.kind}/${message.targetId}`, message.kind, message.userId, message.targetId, encryptPayload(payload, configuration.key, id)]);
  return true;
}
export async function requireEmailAdmin(db: SqlClient, actor: Actor) {
  const user = (await db.query<{ role: string; email: string; email_verified: boolean; suspended: boolean }>("SELECT role,email,email_verified,suspended FROM users WHERE id=$1", [actor.id])).rows[0];
  if (!user || user.role !== "admin" || user.email !== actor.email || user.email_verified !== true || user.suspended !== false || actor.mfaVerified !== true) throw new AdmissionError(403, "access_denied", "Access is not available.");
}
export async function emailStatus(db: SqlClient) {
  return (await db.query("SELECT status,count(*)::integer AS count,min(created_at) AS oldest FROM email_outbox GROUP BY status ORDER BY status")).rows;
}
type Queued = { id: string; kind: EmailKind; user_id: string; target_id: string; payload: string | null; attempts: number; expired: boolean };
export async function drainOneEmail(db: SqlClient, configuration: EmailConfiguration, provider: EmailProvider) {
  return transaction(db, async () => {
    const row = (await db.query<Queued>(`SELECT id,kind,user_id,target_id,payload,attempts,(expires_at<=clock_timestamp()) AS expired
      FROM email_outbox WHERE status='queued' AND (next_attempt_at<=clock_timestamp() OR expires_at<=clock_timestamp())
      ORDER BY created_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`)).rows[0];
    if (!row) return { processed: false };
    let state = row.expired || row.attempts >= 8 ? "expired" : "queued", providerId: string | null = null;
    if (state === "queued") {
      try {
        const payload = decryptPayload(row.payload || "", configuration.key, row.id);
        const user = (await db.query<{ email: string; email_verified: boolean; suspended: boolean }>("SELECT email,email_verified,suspended FROM users WHERE id=$1", [row.user_id])).rows[0];
        if (!user || user.email !== payload.to[0] || !user.email_verified || user.suspended || !configuration.recipients.includes(user.email) || payload.from !== configuration.from) state = "suppressed";
        if (state === "queued" && row.kind === "invitation-issued") {
          const invitation = (await db.query<{ user_id: string; target_email: string; token_hash: string; usable: boolean }>(`SELECT user_id,target_email,token_hash,
            (revoked_at IS NULL AND accepted_at IS NULL AND expires_at>clock_timestamp()) AS usable FROM invitations WHERE id=$1`, [row.target_id])).rows[0];
          const token = /^([A-Za-z0-9_-]{43})$/m.exec(payload.text)?.[1];
          if (!invitation || invitation.user_id !== row.user_id || invitation.target_email !== user?.email || !invitation.usable || !token || createHash("sha256").update(token).digest("hex") !== invitation.token_hash) state = "suppressed";
        } else if (state === "queued") {
          const application = (await db.query<{ user_id: string; status: string; accepted_at: Date | null }>("SELECT user_id,status,accepted_at FROM applications WHERE id=$1", [row.target_id])).rows[0];
          if (!application || application.user_id !== row.user_id || ["rejected", "withdrawn"].includes(application.status) || (row.kind === "invitation-accepted" && !application.accepted_at)) state = "suppressed";
        }
        if (state === "queued") { providerId = await provider.send(payload, row.id); state = "accepted"; }
      } catch (error) {
        if (error instanceof EmailProviderError && error.retryable && row.attempts < 7) state = "queued";
        else state = "failed";
      }
    }
    await db.query(`UPDATE email_outbox SET status=$2::text,attempts=least(attempts+1,8),provider_id=$3,
      payload=CASE WHEN $2='queued' THEN payload ELSE NULL END,
      next_attempt_at=clock_timestamp()+($4::integer*interval '1 minute'),
      accepted_at=CASE WHEN $2='accepted' THEN now() ELSE NULL END WHERE id=$1`, [row.id, state, providerId, Math.min(60, 2 ** row.attempts)]);
    await db.query("INSERT INTO audit_events(actor_id,action,target_id,request_id) VALUES(NULL,$1,$2,$3)", [`email.${state}`, row.id, randomUUID()]);
    return { processed: true, status: state };
  });
}
