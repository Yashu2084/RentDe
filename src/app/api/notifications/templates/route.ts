import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, ServiceError } from "@/lib/utils/api-response";

const updateTemplateSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().trim().max(200).optional().nullable(),
  body: z.string().trim().min(5).max(2000),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("notifications:write");
    const body = await req.json();
    const parsed = updateTemplateSchema.parse(body);

    const existing = await prisma.notificationTemplate.findFirst({
      where: { id: parsed.id, organizationId: ctx.organization.id },
    });
    if (!existing) throw new ServiceError("Template not found", 404);

    const template = await prisma.notificationTemplate.update({
      where: { id: existing.id },
      data: {
        subject: parsed.subject ?? existing.subject,
        body: parsed.body,
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      },
    });
    return NextResponse.json({ template });
  } catch (error) {
    return handleApiError(error);
  }
}
