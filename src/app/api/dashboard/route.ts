import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import {
  getOwnerDashboardData,
  type DashboardRangeKey,
} from "@/services/dashboard.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("properties:read");
    const sp = req.nextUrl.searchParams;
    const data = await getOwnerDashboardData(ctx.organization.id, {
      range: (sp.get("range") as DashboardRangeKey) || "current_month",
      from: sp.get("from") ?? undefined,
      to: sp.get("to") ?? undefined,
      propertyId: sp.get("propertyId") ?? undefined,
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}
