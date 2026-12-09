import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { globalWorkspaceSearch } from "@/services/dashboard.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("properties:read");
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const results = await globalWorkspaceSearch(ctx.organization.id, q);
    return NextResponse.json(results);
  } catch (error) {
    return handleApiError(error);
  }
}
