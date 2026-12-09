import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/utils/api-response";

const updateOrgSchema = z.object({
  name: z.string().trim().min(2).max(120),
  businessEmail: z.string().trim().email().optional().or(z.literal("")).nullable(),
  businessPhone: z.string().trim().max(20).optional().nullable(),
  businessAddress: z.string().trim().max(400).optional().nullable(),
  gstNumber: z.string().trim().max(30).optional().nullable(),
  panNumber: z.string().trim().max(20).optional().nullable(),
  autoReminders: z.boolean().optional(),
  reminderDaysBefore: z.coerce.number().int().min(0).max(30).optional(),
});

export async function GET() {
  try {
    const ctx = await requireApiAuth("properties:read");
    const org = await prisma.organization.findUniqueOrThrow({
      where: { id: ctx.organization.id },
    });
    return NextResponse.json({ organization: org, user: ctx.user });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("settings:write");
    const body = await req.json();
    const parsed = updateOrgSchema.parse(body);

    const org = await prisma.organization.update({
      where: { id: ctx.organization.id },
      data: {
        name: parsed.name,
        businessEmail: parsed.businessEmail || null,
        businessPhone: parsed.businessPhone || null,
        businessAddress: parsed.businessAddress || null,
        gstNumber: parsed.gstNumber || null,
        panNumber: parsed.panNumber || null,
        ...(parsed.autoReminders !== undefined
          ? { autoReminders: parsed.autoReminders }
          : {}),
        ...(parsed.reminderDaysBefore !== undefined
          ? { reminderDaysBefore: parsed.reminderDaysBefore }
          : {}),
      },
    });
    return NextResponse.json({ organization: org });
  } catch (error) {
    return handleApiError(error);
  }
}
