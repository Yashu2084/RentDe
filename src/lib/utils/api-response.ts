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
    if (
      error.code === "P2024" ||
      error.code === "P2021" ||
      error.code === "P2022" ||
      error.code === "P1001" ||
      error.code === "P1002"
    ) {
      console.error("[RENTDE DB ERROR]", error.code);
      return NextResponse.json(
        { error: "Database service is temporarily unavailable" },
        { status: 503 }
      );
    }
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error("[RENTDE DB INIT ERROR]", error.errorCode ?? "INIT_FAILED");
    return NextResponse.json(
      { error: "Database service is temporarily unavailable" },
      { status: 503 }
    );
  }

  if (process.env.NODE_ENV !== "production") {
    console.error("[RENTDE API ERROR]", error);
  } else {
    const safeSummary =
      error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error";
    console.error("[RENTDE API ERROR]", safeSummary);
  }
  return NextResponse.json(
    { error: "An unexpected server error occurred" },
    { status: 500 }
  );
}
