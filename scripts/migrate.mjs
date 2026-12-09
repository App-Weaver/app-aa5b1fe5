import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

async function migrate() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is required to run migrations.");
    process.exit(1);
  }

  const sql = neon(databaseUrl);
  const schemaPath = resolve(process.cwd(), "src/db/schema.sql");
  const schemaSql = await readFile(schemaPath, "utf8");

  const statements = schemaSql
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));

  for (const stmt of statements) {
    await sql.query(stmt);
  }

  console.log(`Applied ${statements.length} migration statements successfully.`);
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
