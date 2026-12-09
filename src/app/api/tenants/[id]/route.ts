import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateTenantSchema } from "@/lib/validations/tenant";
import { getTenantProfile } from "@/services/tenant.service";
import { handleApiError, ServiceError } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("tenants:read");
    const { id } = await params;
    const profile = await getTenantProfile(ctx.organization.id, id);
    return NextResponse.json(profile);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("tenants:write");
    const { id } = await params;
    const existing = await prisma.tenant.findFirst({
      where: { id, organizationId: ctx.organization.id },
    });
    if (!existing) throw new ServiceError("Tenant not found", 404);

    const body = await req.json();
    const parsed = updateTenantSchema.parse(body);
    const tenant = await prisma.tenant.update({
      where: { id },
      data: {
        ...parsed,
        email: parsed.email === "" ? null : parsed.email,
      },
    });
    return NextResponse.json({ tenant });
  } catch (error) {
    return handleApiError(error);
  }
}
