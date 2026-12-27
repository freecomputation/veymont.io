import { defineConfig } from "drizzle-kit";

// Generating SQL never requires credentials and does not contact a database.
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./db/migrations",
  strict: true,
  verbose: true,
});
