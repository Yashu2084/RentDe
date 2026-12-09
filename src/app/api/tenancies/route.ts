import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { createTenancyInputSchema } from "@/lib/validations/tenant";
import { createTenancy, listTenancies } from "@/services/tenant.service";
import { handleApiError } from "@/lib/utils/api-response";
import { z } from "zod";

const createTenancyRouteSchema = createTenancyInputSchema.extend({
  tenantId: z.string().uuid("Select a valid tenant"),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("tenancies:read");
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const propertyId = req.nextUrl.searchParams.get("propertyId") ?? undefined;
    const tenancies = await listTenancies(ctx.organization.id, {
      status,
      propertyId,
    });
    return NextResponse.json({ tenancies });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("tenancies:write");
    const body = await req.json();
    const parsed = createTenancyRouteSchema.parse(body);
    const tenancy = await createTenancy(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ tenancy }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
