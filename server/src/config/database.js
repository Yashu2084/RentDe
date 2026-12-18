const { PrismaClient } = require("@prisma/client");

function getOrCreateClient() {
  if (globalThis.prisma) {
    return globalThis.prisma;
  }
  if (!globalThis.__rentdePrisma) {
    globalThis.__rentdePrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalThis.__rentdePrisma;
}

const prisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getOrCreateClient();
      const value = client[prop];
      return typeof value === "function" ? value.bind(client) : value;
    },
  }
);

async function ensureDatabaseAvailable() {
  await prisma.$queryRaw`SELECT 1`;
}

module.exports = {
  prisma,
  getOrCreateClient,
  ensureDatabaseAvailable,
};
