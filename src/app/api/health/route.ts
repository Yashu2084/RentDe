import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { status: "ok", database: "connected" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const code =
      err instanceof Error ? err.name : "DatabaseConnectionError";
    console.error("[HEALTHCHECK]", code);
    return NextResponse.json(
      { status: "error", database: "disconnected" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
