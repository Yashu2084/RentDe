const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");
const { PGLiteSocketServer } = require("@electric-sql/pglite-socket");

async function startLocalPostgres({
  dataDir = path.resolve(process.cwd(), ".local-pg"),
  port = Number(process.env.LOCAL_PG_PORT || 5432),
  host = "127.0.0.1",
} = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  await db.waitReady;

  const existingTable = await db.query(
    `SELECT to_regclass('public."User"') AS tbl`
  );
  if (!existingTable.rows[0]?.tbl) {
    const migrationsDir = path.resolve(process.cwd(), "prisma", "migrations");
    if (fs.existsSync(migrationsDir)) {
      const dirs = fs
        .readdirSync(migrationsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort();
      for (const dir of dirs) {
        const sqlFile = path.join(migrationsDir, dir, "migration.sql");
        if (fs.existsSync(sqlFile)) {
          await db.exec(fs.readFileSync(sqlFile, "utf8"));
        }
      }
    }
  }

  const server = new PGLiteSocketServer({ db, port, host });
  await server.start();
  const url = `postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable&connection_limit=1`;

  return {
    db,
    server,
    url,
    async stop() {
      await server.stop();
      await db.close();
    },
  };
}

if (require.main === module) {
  startLocalPostgres()
    .then(({ url, stop }) => {
      console.log(`[local-pg] Listening at ${url}`);
      const shutdown = async () => {
        await stop();
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);
    })
    .catch((err) => {
      console.error("[local-pg] Failed to start:", err);
      process.exit(1);
    });
}

module.exports = { startLocalPostgres };
