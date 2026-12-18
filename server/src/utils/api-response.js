const { Prisma } = require("@prisma/client");
const { ZodError } = require("zod");

class AuthorizationError extends Error {
  constructor(message, statusCode = 401) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

class ServiceError extends Error {
  constructor(message, statusCode = 400, code) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

function buildFieldErrors(error) {
  const fieldErrors = {};
  for (const issue of error.errors) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

const DB_UNAVAILABLE_CODES = new Set([
  "P1000",
  "P1001",
  "P1002",
  "P1003",
  "P1008",
  "P1011",
  "P1017",
  "P2024",
]);

const DB_SCHEMA_ERROR_CODES = new Set(["P2021", "P2022"]);

function sanitizeDiagnosticMessage(message) {
  return String(message || "")
    .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "postgresql://[REDACTED]")
    .replace(/(password|secret|token)=[^\s&;"']+/gi, "$1=[REDACTED]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

function sendApiError(res, error) {
  if (error instanceof AuthorizationError) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  if (error instanceof ServiceError) {
    return res
      .status(error.statusCode)
      .json({ error: error.message, code: error.code });
  }
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: error.errors[0]?.message ?? "Validation failed",
      fieldErrors: buildFieldErrors(error),
      issues: error.errors,
    });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  if (error instanceof SyntaxError) {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return res
        .status(409)
        .json({ error: "A record with this value already exists" });
    }
    if (DB_UNAVAILABLE_CODES.has(error.code)) {
      console.error(
        "[RENTDE DB ERROR]",
        error.code,
        sanitizeDiagnosticMessage(error.message)
      );
      return res
        .status(503)
        .json({ error: "Database service is temporarily unavailable" });
    }
    if (DB_SCHEMA_ERROR_CODES.has(error.code)) {
      console.error(
        "[RENTDE DB SCHEMA ERROR]",
        error.code,
        "Run prisma migrate deploy against the target database."
      );
      return res
        .status(500)
        .json({ error: "An unexpected server error occurred" });
    }
    console.error(
      "[RENTDE DB REQUEST ERROR]",
      error.code,
      sanitizeDiagnosticMessage(error.message)
    );
    return res.status(500).json({ error: "An unexpected server error occurred" });
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error(
      "[RENTDE DB INIT ERROR]",
      error.errorCode ?? "INIT_FAILED",
      sanitizeDiagnosticMessage(error.message)
    );
    return res
      .status(503)
      .json({ error: "Database service is temporarily unavailable" });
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

  return res.status(500).json({ error: "An unexpected server error occurred" });
}

module.exports = {
  AuthorizationError,
  ServiceError,
  sanitizeDiagnosticMessage,
  sendApiError,
};
