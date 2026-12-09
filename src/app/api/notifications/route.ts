import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createAndDispatchNotification,
  listNotificationsAndTemplates,
} from "@/services/notification.service";
import { handleApiError } from "@/lib/utils/api-response";
import { NotificationChannel, NotificationType } from "@prisma/client";

const sendNotificationSchema = z.object({
  tenantId: z.string().uuid().optional().nullable(),
  tenancyId: z.string().uuid().optional().nullable(),
  type: z.nativeEnum(NotificationType),
  channel: z.nativeEnum(NotificationChannel),
  recipientName: z.string().trim().min(1),
  recipientAddress: z.string().trim().optional().nullable(),
  subject: z.string().trim().optional().nullable(),
  message: z.string().trim().min(2, "Message cannot be empty").max(2000),
  scheduledFor: z.string().optional().nullable(),
});

export async function GET() {
  try {
    const ctx = await requireApiAuth("notifications:read");
    const data = await listNotificationsAndTemplates(ctx.organization.id);
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("notifications:write");
    const body = await req.json();
    const parsed = sendNotificationSchema.parse(body);

    const notification = await createAndDispatchNotification({
      organizationId: ctx.organization.id,
      userId: ctx.user.id,
      tenantId: parsed.tenantId ?? null,
      tenancyId: parsed.tenancyId ?? null,
      type: parsed.type,
      channel: parsed.channel,
      recipientName: parsed.recipientName,
      recipientAddress: parsed.recipientAddress ?? null,
      subject: parsed.subject ?? null,
      message: parsed.message,
      scheduledFor: parsed.scheduledFor ? new Date(parsed.scheduledFor) : null,
    });

    return NextResponse.json({ notification }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("notifications:write");
    const body = await req.json();
    if (body.markAllRead) {
      await prisma.notification.updateMany({
        where: { organizationId: ctx.organization.id, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }
    if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, organizationId: ctx.organization.id },
        data: { isRead: true },
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
