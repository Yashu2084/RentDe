import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error("Usage: tsx scripts/with-local-pg.ts <command> [args...]");
    process.exit(1);
  }

  const dataDir = path.resolve(process.cwd(), ".pglite-data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new PGlite(dataDir);
  await db.waitReady;

  const port = Number(process.env.LOCAL_PG_PORT ?? 55432);
  const host = "127.0.0.1";
  const server = new PGLiteSocketServer({ db, port, host });
  await server.start();

  // Apply SQL migrations cleanly before launching child command
  await db.exec(`
    CREATE TABLE IF NOT EXISTS "_rentde_local_migrations" (
      "name" TEXT PRIMARY KEY,
      "applied_at" TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
  const migrationsDir = path.resolve(process.cwd(), "prisma", "migrations");
  if (fs.existsSync(migrationsDir)) {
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
        await db.exec(fs.readFileSync(sqlPath, "utf8"));
        await db.query(
          `INSERT INTO "_rentde_local_migrations" ("name") VALUES ($1)`,
          [dir]
        );
      }
    }
  }

  const [cmd, ...cmdArgs] = args;
  const child = spawn(cmd, cmdArgs, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      DATABASE_URL: `postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable&connection_limit=1`,
    },
  });

  const exitCode: number = await new Promise((resolve) => {
    child.on("close", (code) => resolve(code ?? 1));
  });

  await server.stop();
  await db.close();
  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
