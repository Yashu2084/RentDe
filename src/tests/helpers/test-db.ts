import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

export interface TestDbHandle {
  db: PGlite;
  server: PGLiteSocketServer;
  prisma: PrismaClient;
  url: string;
  stop: () => Promise<void>;
}

let nextPort = 56100 + Math.floor(Math.random() * 1000);

export async function startTestDatabase(): Promise<TestDbHandle> {
  const db = new PGlite();
  await db.waitReady;

  const migrationsDir = path.resolve(process.cwd(), "prisma", "migrations");
  const entries = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const dir of entries) {
    const sqlPath = path.join(migrationsDir, dir, "migration.sql");
    if (fs.existsSync(sqlPath)) {
      const sql = fs.readFileSync(sqlPath, "utf8");
      await db.exec(sql);
    }
  }

  const port = nextPort++;
  const host = "127.0.0.1";
  const server = new PGLiteSocketServer({ db, port, host });
  await server.start();

  const url = `postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable&connection_limit=1`;
  process.env.DATABASE_URL = url;

  const prisma = new PrismaClient({
    datasources: { db: { url } },
  });

  const g = globalThis as unknown as { prisma?: PrismaClient };
  g.prisma = prisma;

  return {
    db,
    server,
    prisma,
    url,
    stop: async () => {
      await prisma.$disconnect();
      await server.stop();
      await db.close();
    },
  };
}
