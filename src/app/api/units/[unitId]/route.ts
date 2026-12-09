import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { updateUnitSchema } from "@/lib/validations/property";
import { updateUnit } from "@/services/property.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ unitId: string }> }
) {
  try {
    const ctx = await requireApiAuth("properties:write");
    const { unitId } = await params;
    const body = await req.json();
    const parsed = updateUnitSchema.parse(body);
    const unit = await updateUnit(
      ctx.organization.id,
      unitId,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ unit });
  } catch (error) {
    return handleApiError(error);
  }
}
