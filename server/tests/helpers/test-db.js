const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");
const { PGLiteSocketServer } = require("@electric-sql/pglite-socket");
const { PrismaClient } = require("@prisma/client");

let db = null;
let socketServer = null;
let testPrisma = null;
let nextPort = 57100 + Math.floor(Math.random() * 1000);

async function setupTestDatabase() {
  if (testPrisma) {
    return testPrisma;
  }

  db = new PGlite();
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
  socketServer = new PGLiteSocketServer({ db, port, host });
  await socketServer.start();

  const url = `postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable&connection_limit=1`;
  process.env.DATABASE_URL = url;

  testPrisma = new PrismaClient({
    datasources: { db: { url } },
  });
  await testPrisma.$connect();
  globalThis.prisma = testPrisma;
  return testPrisma;
}

async function cleanDatabase() {
  if (!testPrisma) return;
  const tables = [
    "AuditLog",
    "ScheduledJob",
    "PaymentAllocation",
    "Payment",
    "RentInvoice",
    "RentRevision",
    "SecurityDeposit",
    "Notification",
    "NotificationTemplate",
    "MaintenanceRequest",
    "Expense",
    "Document",
    "Agreement",
    "Tenancy",
    "Tenant",
    "Unit",
    "Property",
    "OrganizationMember",
    "Organization",
    "Session",
    "Account",
    "VerificationToken",
    "User",
  ];
  for (const table of tables) {
    await testPrisma.$executeRawUnsafe(
      `TRUNCATE TABLE "${table}" RESTART IDENTITY CASCADE`
    );
  }
}

async function teardownTestDatabase() {
  if (testPrisma) {
    await testPrisma.$disconnect();
    testPrisma = null;
  }
  if (socketServer) {
    await socketServer.stop();
    socketServer = null;
  }
  if (db) {
    await db.close();
    db = null;
  }
  globalThis.prisma = undefined;
}

module.exports = {
  setupTestDatabase,
  cleanDatabase,
  teardownTestDatabase,
};
