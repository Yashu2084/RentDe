import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Shared PrismaClient singleton reused across Next.js route modules and
 * warm serverless function invocations to prevent connection pool exhaustion.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

globalForPrisma.prisma = prisma;

/**
 * Verifies that PostgreSQL is configured and accepting queries.
 */
export async function ensureDatabaseAvailable(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
