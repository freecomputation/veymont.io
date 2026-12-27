import { Pool } from "@neondatabase/serverless";
import { assertRuntimeDatabaseRole } from "../lib/database/permissions.ts";
import type { SqlClient, QueryRow } from "../lib/database/sql.ts";

// Read-only inspection through the same Neon driver used by the web runtime.
// Export the relevant URL in the caller's shell; never log credentials.
const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && !["--billing", "--content", "--email", "--chat"].includes(args[0]))) throw new Error("Use no arguments for admissions, --billing for billing, --content for content, --email for delivery, or --chat for community.");
const boundary = args[0] === "--chat" ? "chat" : args[0] === "--email" ? "email" : args[0] === "--content" ? "content" : args[0] === "--billing" ? "billing" : "admissions";
const connectionString = boundary === "chat" ? process.env.CHAT_DATABASE_URL : boundary === "email" ? process.env.EMAIL_DATABASE_URL : boundary === "content" ? process.env.CONTENT_DATABASE_URL : boundary === "billing" ? process.env.BILLING_DATABASE_URL : process.env.DATABASE_URL;
if (!connectionString) throw new Error("Export the selected runtime database URL before running this check.");
const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 8000 });
try {
  const connection = await pool.connect();
  try {
    const client: SqlClient = { async query<R extends QueryRow>(text: string, params?: unknown[]) {
      return { rows: (await connection.query(text, params)).rows as R[] };
    } };
    await client.query("SET search_path TO pg_catalog, public, pg_temp");
    await assertRuntimeDatabaseRole(client, boundary);
    console.log(`Runtime database grants match the ${boundary} policy. No application data was changed.`);
  } finally { connection.release(); }
} catch {
  console.error("Runtime database validation failed. Review role grants, connectivity, and schema before activation.");
  process.exitCode = 1;
} finally { await pool.end(); }
