import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { updatePropertySchema } from "@/lib/validations/property";
import {
  getPropertyDashboard,
  updateProperty,
} from "@/services/property.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("properties:read");
    const { id } = await params;
    const dashboard = await getPropertyDashboard(ctx.organization.id, id);
    return NextResponse.json(dashboard);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("properties:write");
    const { id } = await params;
    const body = await req.json();
    const parsed = updatePropertySchema.parse(body);
    const property = await updateProperty(
      ctx.organization.id,
      id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ property });
  } catch (error) {
    return handleApiError(error);
  }
}
