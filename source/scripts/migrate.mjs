import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

if (process.env.CONFIRM_DATABASE_MIGRATION !== "1" || !process.env.MIGRATION_DATABASE_URL) {
  throw new Error("Review SQL and backups, then explicitly set MIGRATION_DATABASE_URL and CONFIRM_DATABASE_MIGRATION=1. No migration was run.");
}
const pool = new Pool({ connectionString: process.env.MIGRATION_DATABASE_URL, max: 1, connectionTimeoutMillis: 8000 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "db/migrations" });
  console.log("Reviewed database migrations applied successfully.");
} finally { await pool.end(); }
