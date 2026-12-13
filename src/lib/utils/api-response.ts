import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AuthorizationError } from "@/lib/auth";

export class ServiceError extends Error {
  statusCode: number;
  code?: string;
  constructor(message: string, statusCode = 400, code?: string) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function buildFieldErrors(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.errors) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

const DB_UNAVAILABLE_CODES = new Set([
  "P1000", // Authentication failed against database server
  "P1001", // Can't reach database server
  "P1002", // Database server timed out
  "P1003", // Database does not exist
  "P1008", // Operations timed out
  "P1011", // Error opening a TLS connection
  "P1017", // Server has closed the connection
  "P2024", // Timed out fetching a new connection from the connection pool
]);

const DB_SCHEMA_ERROR_CODES = new Set([
  "P2021", // Table does not exist in the current database
  "P2022", // Column does not exist in the current database
]);

/**
 * Strips database connection strings and credentials before logging diagnostics.
 */
export function sanitizeDiagnosticMessage(message: string): string {
  return message
    .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "postgresql://[REDACTED]")
    .replace(/(password|secret|token)=[^\s&;"']+/gi, "$1=[REDACTED]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

export function handleApiError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.errors[0]?.message ?? "Validation failed",
        fieldErrors: buildFieldErrors(error),
        issues: error.errors,
      },
      { status: 400 }
    );
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "A record with this value already exists" },
        { status: 409 }
      );
    }
    if (DB_UNAVAILABLE_CODES.has(error.code)) {
      console.error(
        "[RENTDE DB ERROR]",
        error.code,
        sanitizeDiagnosticMessage(error.message)
      );
      return NextResponse.json(
        { error: "Database service is temporarily unavailable" },
        { status: 503 }
      );
    }
    if (DB_SCHEMA_ERROR_CODES.has(error.code)) {
      console.error(
        "[RENTDE DB SCHEMA ERROR]",
        error.code,
        "Run prisma migrate deploy against the target database."
      );
      return NextResponse.json(
        { error: "An unexpected server error occurred" },
        { status: 500 }
      );
    }
    console.error(
      "[RENTDE DB REQUEST ERROR]",
      error.code,
      sanitizeDiagnosticMessage(error.message)
    );
    return NextResponse.json(
      { error: "An unexpected server error occurred" },
      { status: 500 }
    );
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error(
      "[RENTDE DB INIT ERROR]",
      error.errorCode ?? "INIT_FAILED",
      sanitizeDiagnosticMessage(error.message)
    );
    return NextResponse.json(
      { error: "Database service is temporarily unavailable" },
      { status: 503 }
    );
  }

  if (process.env.NODE_ENV !== "production") {
    console.error("[RENTDE API ERROR]", error);
  } else {
    const safeSummary =
      error instanceof Error
        ? `${error.name}: ${sanitizeDiagnosticMessage(error.message)}`
        : "Unknown error";
    console.error("[RENTDE API ERROR]", safeSummary);
  }
  return NextResponse.json(
    { error: "An unexpected server error occurred" },
    { status: 500 }
  );
}
