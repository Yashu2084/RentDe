import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.resolve(process.cwd(), ".pglite-data");
fs.mkdirSync(dataDir, { recursive: true });

async function applyMigrationsIfNeeded(db: PGlite) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS "_rentde_local_migrations" (
      "name" TEXT PRIMARY KEY,
      "applied_at" TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  const migrationsDir = path.resolve(process.cwd(), "prisma", "migrations");
  if (!fs.existsSync(migrationsDir)) return;

  const entries = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const dir of entries) {
    const existing = await db.query<{ name: string }>(
      `SELECT name FROM "_rentde_local_migrations" WHERE name = $1`,
      [dir]
    );
    if (existing.rows.length > 0) continue;

    const sqlPath = path.join(migrationsDir, dir, "migration.sql");
    if (fs.existsSync(sqlPath)) {
      const sql = fs.readFileSync(sqlPath, "utf8");
      await db.exec(sql);
      await db.query(
        `INSERT INTO "_rentde_local_migrations" ("name") VALUES ($1)`,
        [dir]
      );
      console.log(`[local-pg] Applied migration: ${dir}`);
    }
  }
}

async function main() {
  const db = new PGlite(dataDir);
  await db.waitReady;
  await applyMigrationsIfNeeded(db);

  const port = Number(process.env.LOCAL_PG_PORT ?? 5432);
  const host = process.env.LOCAL_PG_HOST ?? "127.0.0.1";

  const server = new PGLiteSocketServer({ db, port, host });
  await server.start();
  console.log(`RENTDE local PostgreSQL (PGlite) listening on ${host}:${port}`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start local PGlite server:", err);
  process.exit(1);
});
