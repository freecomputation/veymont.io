import { Pool } from "@neondatabase/serverless";
import type { SqlClient, QueryRow } from "../lib/database/sql.ts";
import { assertRuntimeDatabaseRole } from "../lib/database/permissions.ts";
import { emailConfiguration } from "../lib/email/config.ts";
import { ResendProvider } from "../lib/email/provider.ts";
import { drainOneEmail } from "../lib/email/store.ts";

// A short-lived operator job; no queue/payload, recipient, URL or credentials are
// printed. Provision the scheduler and environment outside the web deployment.
if (process.argv.length !== 3 || process.argv[2] !== "--once") throw new Error("Use pnpm email:drain --once to process up to five due staging messages.");
const configuration = emailConfiguration();
if (!configuration) throw new Error("Complete the isolated staging email configuration before running this delivery job.");
const pool = new Pool({ connectionString: configuration.databaseUrl, max: 1, connectionTimeoutMillis: 8000 });
try {
  const connection = await pool.connect();
  try {
    const db: SqlClient = { async query<R extends QueryRow>(text: string, params?: unknown[]) { return { rows: (await connection.query(text, params)).rows as R[] }; } };
    await db.query("SET search_path TO pg_catalog, public, pg_temp");
    await assertRuntimeDatabaseRole(db, "email");
    let processed = 0;
    for (let i = 0; i < 5; i++) { const result = await drainOneEmail(db, configuration, new ResendProvider(configuration)); if (!result.processed) break; processed++; }
    console.log(`Staging email job completed; ${processed} due messages checked. Provider acceptance is not inbox delivery confirmation.`);
  } finally { connection.release(); }
} catch {
  console.error("Staging email delivery job failed. Review provider status and database connectivity using the private operator runbook.");
  process.exitCode = 1;
} finally { await pool.end(); }
