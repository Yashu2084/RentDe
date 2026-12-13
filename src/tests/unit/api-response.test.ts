import { describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import {
  handleApiError,
  sanitizeDiagnosticMessage,
} from "@/lib/utils/api-response";

describe("API Error Handling & Diagnostic Sanitization", () => {
  it("redacts database connection strings and credentials from log messages", () => {
    const raw =
      'Can\'t reach database server at postgresql://admin:SuperSecretPass123@ep-cool-123.us-east-1.aws.neon.tech:5432/rentde?sslmode=require&password=abc';
    const safe = sanitizeDiagnosticMessage(raw);
    expect(safe).not.toContain("SuperSecretPass123");
    expect(safe).not.toContain("admin:");
    expect(safe).not.toContain("password=abc");
    expect(safe).toContain("postgresql://[REDACTED]");
  });

  it("returns 503 for PrismaClientInitializationError and connection-unavailable codes", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const initErr = new Prisma.PrismaClientInitializationError(
        "Environment variable not found: DATABASE_URL.",
        "6.19.3"
      );
      const initRes = handleApiError(initErr);
      expect(initRes.status).toBe(503);
      expect(await initRes.json()).toEqual({
        error: "Database service is temporarily unavailable",
      });

      const connErr = new Prisma.PrismaClientKnownRequestError(
        "Can't reach database server",
        { code: "P1001", clientVersion: "6.19.3" }
      );
      const connRes = handleApiError(connErr);
      expect(connRes.status).toBe(503);
    } finally {
      spy.mockRestore();
    }
  });

  it("returns 500 (not 503) for unapplied migration schema errors and unexpected exceptions", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const schemaErr = new Prisma.PrismaClientKnownRequestError(
        "The table `public.User` does not exist in the current database.",
        { code: "P2021", clientVersion: "6.19.3" }
      );
      const schemaRes = handleApiError(schemaErr);
      expect(schemaRes.status).toBe(500);

      const genericRes = handleApiError(new Error("AUTH_SECRET missing"));
      expect(genericRes.status).toBe(500);
    } finally {
      spy.mockRestore();
    }
  });
});
