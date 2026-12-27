import "server-only";
import { Pool } from "@neondatabase/serverless";
import type { SqlClient, QueryRow } from "./sql";
import { assertRuntimeDatabaseRole, type DatabaseBoundary } from "./permissions";

// Never retain a WebSocket connection across Workers requests. Owner/migration
// credentials are rejected before any identity or admission operation can run.
export async function withDatabase<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  return withConnection(process.env.DATABASE_URL, "admissions", work);
}
export async function withBillingDatabase<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  return withConnection(process.env.BILLING_DATABASE_URL, "billing", work);
}
export async function withContentDatabase<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  return withConnection(process.env.CONTENT_DATABASE_URL, "content", work);
}
export async function withEmailDatabase<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  return withConnection(process.env.EMAIL_DATABASE_URL, "email", work);
}
export async function withChatDatabase<T>(work: (client: SqlClient) => Promise<T>): Promise<T> {
  return withConnection(process.env.CHAT_DATABASE_URL, "chat", work);
}
async function withConnection<T>(connectionString: string | undefined, boundary: DatabaseBoundary, work: (client: SqlClient) => Promise<T>): Promise<T> {
  if (!connectionString) throw new Error("database_not_configured");
  const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 8000 });
  try {
    const connection = await pool.connect();
    try {
      const client: SqlClient = {
        async query<R extends QueryRow>(text: string, params?: unknown[]) {
          const result = await connection.query(text, params);
          return { rows: result.rows as R[] };
        },
      };
      await client.query("SET search_path TO pg_catalog, public, pg_temp");
      await assertRuntimeDatabaseRole(client, boundary);
      return await work(client);
    } finally { connection.release(); }
  } finally { await pool.end(); }
}
