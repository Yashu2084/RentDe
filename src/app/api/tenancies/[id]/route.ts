import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { tenancyLifecycleActionSchema } from "@/lib/validations/tenant";
import {
  getTenancyDetail,
  transitionTenancyLifecycle,
} from "@/services/tenant.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("tenancies:read");
    const { id } = await params;
    const tenancy = await getTenancyDetail(ctx.organization.id, id);
    return NextResponse.json({ tenancy });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("tenancies:write");
    const { id } = await params;
    const body = await req.json();
    const parsed = tenancyLifecycleActionSchema.parse(body);
    const tenancy = await transitionTenancyLifecycle(
      ctx.organization.id,
      id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ tenancy });
  } catch (error) {
    return handleApiError(error);
  }
}
