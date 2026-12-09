import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { createPropertySchema } from "@/lib/validations/property";
import {
  createProperty,
  listPropertiesWithMetrics,
} from "@/services/property.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("properties:read");
    const search = req.nextUrl.searchParams.get("search") ?? undefined;
    const type = req.nextUrl.searchParams.get("type") ?? undefined;
    const properties = await listPropertiesWithMetrics(ctx.organization.id, {
      search,
      type,
    });
    return NextResponse.json({ properties });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("properties:write");
    const body = await req.json();
    const parsed = createPropertySchema.parse(body);
    const property = await createProperty(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ property }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
