/**
 * Applies the local migration SQL files directly to a Turso database.
 *
 * Why this exists: `prisma migrate deploy` cannot run against a libsql://
 * URL — Prisma's migration engine connects over a different mechanism than
 * the query engine, and doesn't understand the libsql:// scheme (fails with
 * P1013). The @libsql/client library used at runtime *does* speak libsql://
 * natively, so this runs the same migration.sql files through that instead.
 * Prisma's own `_prisma_migrations` bookkeeping table isn't created — this
 * only applies schema, so `prisma migrate status` won't recognize it, but
 * the app doesn't care (it queries through the driver adapter either way).
 *
 * Usage:
 *   DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:migrate:turso
 */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@libsql/client";

const url = process.env.DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !url.startsWith("libsql://")) {
  console.error("Set DATABASE_URL to a libsql:// Turso URL before running this (refusing to run against a local file).");
  process.exit(1);
}
if (!authToken) {
  console.error("Set TURSO_AUTH_TOKEN.");
  process.exit(1);
}

async function main() {
  const client = createClient({ url: url!, authToken });
  const migrationsDir = join(__dirname, "..", "prisma", "migrations");
  const folders = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const folder of folders) {
    const sqlPath = join(migrationsDir, folder, "migration.sql");
    const sql = readFileSync(sqlPath, "utf-8");
    console.log(`Applying ${folder}...`);
    await client.executeMultiple(sql);
  }

  console.log(`Applied ${folders.length} migration(s) to Turso.`);
  client.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
