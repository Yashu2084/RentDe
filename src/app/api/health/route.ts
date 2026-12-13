import { NextResponse } from "next/server";
import { ensureDatabaseAvailable } from "@/lib/prisma";
import { sanitizeDiagnosticMessage } from "@/lib/utils/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseAvailable();
    return NextResponse.json(
      { status: "ok", database: "connected" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const summary =
      err instanceof Error
        ? `${err.name}: ${sanitizeDiagnosticMessage(err.message)}`
        : "DatabaseConnectionError";
    console.error("[HEALTHCHECK]", summary);
    return NextResponse.json(
      { status: "error", database: "disconnected" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
