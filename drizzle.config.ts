import { defineConfig } from "drizzle-kit";

// `bun run db:*` loads .env, so DATABASE_URL comes from there. `db:generate` does not need it.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
  strict: true,
  verbose: true,
});
