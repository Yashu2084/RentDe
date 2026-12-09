import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { createTenantSchema } from "@/lib/validations/tenant";
import { listTenants, registerTenant } from "@/services/tenant.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("tenants:read");
    const search = req.nextUrl.searchParams.get("search") ?? undefined;
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const tenants = await listTenants(ctx.organization.id, { search, status });
    return NextResponse.json({ tenants });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("tenants:write");
    const body = await req.json();
    const parsed = createTenantSchema.parse(body);
    const result = await registerTenant(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
