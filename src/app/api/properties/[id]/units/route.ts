import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createUnitSchema } from "@/lib/validations/property";
import { createUnit } from "@/services/property.service";
import { handleApiError, ServiceError } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("properties:read");
    const { id } = await params;
    const property = await prisma.property.findFirst({
      where: { id, organizationId: ctx.organization.id },
      select: { id: true, name: true },
    });
    if (!property) {
      throw new ServiceError("Property not found", 404);
    }

    const units = await prisma.unit.findMany({
      where: { organizationId: ctx.organization.id, propertyId: id },
      include: {
        tenancies: {
          where: {
            status: { in: ["UPCOMING", "ACTIVE", "NOTICE_GIVEN", "VACATING"] },
          },
          include: {
            tenant: { select: { id: true, fullName: true, mobileNumber: true } },
          },
        },
      },
      orderBy: [{ floor: "asc" }, { unitNumber: "asc" }],
    });

    return NextResponse.json({ property, units });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("properties:write");
    const { id } = await params;
    const body = await req.json();
    const parsed = createUnitSchema.parse(body);
    const unit = await createUnit(
      ctx.organization.id,
      id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ unit }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
