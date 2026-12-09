import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/services/audit.service";
import {
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from "@prisma/client";

export function renderNotificationTemplate(
  templateBody: string,
  variables: Record<string, string>
): string {
  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    return variables[key] ?? `{{${key}}}`;
  });
}

export function getProviderConfigurationStatus() {
  return {
    inApp: true,
    email: Boolean(process.env.RESEND_API_KEY),
    whatsapp: Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    ),
    sms: Boolean(process.env.SMS_PROVIDER && process.env.SMS_API_KEY),
  };
}

async function dispatchExternalProvider(params: {
  channel: NotificationChannel;
  recipientAddress?: string | null;
  subject?: string | null;
  message: string;
}): Promise<{
  status: NotificationStatus;
  providerReference?: string;
  errorMessage?: string;
  sentAt?: Date;
}> {
  if (params.channel === NotificationChannel.IN_APP) {
    return {
      status: NotificationStatus.DELIVERED,
      providerReference: `inapp-${Date.now()}`,
      sentAt: new Date(),
    };
  }

  if (params.channel === NotificationChannel.EMAIL) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        status: NotificationStatus.SKIPPED_UNCONFIGURED,
        errorMessage: "Email provider (RESEND_API_KEY) is not configured.",
      };
    }
    if (!params.recipientAddress) {
      return {
        status: NotificationStatus.FAILED,
        errorMessage: "Tenant email address is missing.",
      };
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "RENTDE <noreply@rentde.in>",
        to: [params.recipientAddress],
        subject: params.subject || "RENTDE Notification",
        text: params.message,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        status: NotificationStatus.FAILED,
        errorMessage: data?.message || `Email provider error (${res.status})`,
      };
    }
    return {
      status: NotificationStatus.SENT,
      providerReference: data.id ?? undefined,
      sentAt: new Date(),
    };
  }

  if (params.channel === NotificationChannel.WHATSAPP) {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !phoneId) {
      return {
        status: NotificationStatus.SKIPPED_UNCONFIGURED,
        errorMessage:
          "WhatsApp Business Cloud API credentials are not configured.",
      };
    }
    if (!params.recipientAddress) {
      return {
        status: NotificationStatus.FAILED,
        errorMessage: "Tenant mobile number is missing.",
      };
    }

    const cleanPhone = params.recipientAddress.replace(/[^0-9]/g, "");
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${phoneId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanPhone,
          type: "text",
          text: { body: params.message },
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        status: NotificationStatus.FAILED,
        errorMessage:
          data?.error?.message || `WhatsApp API error (${res.status})`,
      };
    }
    return {
      status: NotificationStatus.SENT,
      providerReference: data?.messages?.[0]?.id ?? undefined,
      sentAt: new Date(),
    };
  }

  // SMS
  if (!process.env.SMS_PROVIDER || !process.env.SMS_API_KEY) {
    return {
      status: NotificationStatus.SKIPPED_UNCONFIGURED,
      errorMessage: "SMS provider credentials are not configured.",
    };
  }
  return {
    status: NotificationStatus.SKIPPED_UNCONFIGURED,
    errorMessage: `SMS adapter for ${process.env.SMS_PROVIDER} requires endpoint configuration.`,
  };
}

export async function createAndDispatchNotification(params: {
  organizationId: string;
  userId?: string | null;
  tenantId?: string | null;
  tenancyId?: string | null;
  type: NotificationType;
  channel: NotificationChannel;
  recipientName: string;
  recipientAddress?: string | null;
  subject?: string | null;
  message: string;
  scheduledFor?: Date | null;
}) {
  // Check tenant opt-in consent if tenantId is provided
  if (params.tenantId) {
    const tenant = await prisma.tenant.findFirst({
      where: { id: params.tenantId, organizationId: params.organizationId },
    });
    if (!tenant) {
      throw new ServiceError("Tenant not found in workspace", 404);
    }
    if (
      (params.channel === NotificationChannel.WHATSAPP && !tenant.whatsappOptIn) ||
      (params.channel === NotificationChannel.SMS && !tenant.smsOptIn) ||
      (params.channel === NotificationChannel.EMAIL && !tenant.emailOptIn)
    ) {
      return prisma.notification.create({
        data: {
          organizationId: params.organizationId,
          tenantId: params.tenantId,
          tenancyId: params.tenancyId ?? null,
          createdByUserId: params.userId ?? null,
          type: params.type,
          channel: params.channel,
          recipientName: params.recipientName,
          recipientAddress: params.recipientAddress ?? null,
          subject: params.subject ?? null,
          message: params.message,
          status: NotificationStatus.FAILED,
          errorMessage: `Tenant has opted out of ${params.channel} communications.`,
        },
      });
    }
  }

  const isFutureScheduled =
    params.scheduledFor && params.scheduledFor.getTime() > Date.now();

  if (isFutureScheduled) {
    return prisma.notification.create({
      data: {
        organizationId: params.organizationId,
        tenantId: params.tenantId ?? null,
        tenancyId: params.tenancyId ?? null,
        createdByUserId: params.userId ?? null,
        type: params.type,
        channel: params.channel,
        recipientName: params.recipientName,
        recipientAddress: params.recipientAddress ?? null,
        subject: params.subject ?? null,
        message: params.message,
        scheduledFor: params.scheduledFor,
        status: NotificationStatus.SCHEDULED,
      },
    });
  }

  const dispatchResult = await dispatchExternalProvider({
    channel: params.channel,
    recipientAddress: params.recipientAddress,
    subject: params.subject,
    message: params.message,
  });

  const record = await prisma.notification.create({
    data: {
      organizationId: params.organizationId,
      tenantId: params.tenantId ?? null,
      tenancyId: params.tenancyId ?? null,
      createdByUserId: params.userId ?? null,
      type: params.type,
      channel: params.channel,
      recipientName: params.recipientName,
      recipientAddress: params.recipientAddress ?? null,
      subject: params.subject ?? null,
      message: params.message,
      scheduledFor: params.scheduledFor ?? null,
      status: dispatchResult.status,
      providerReference: dispatchResult.providerReference ?? null,
      errorMessage: dispatchResult.errorMessage ?? null,
      sentAt: dispatchResult.sentAt ?? null,
    },
  });

  await recordAuditLog({
    organizationId: params.organizationId,
    userId: params.userId ?? null,
    action: "NOTIFICATION_DISPATCHED",
    entityType: "Notification",
    entityId: record.id,
    summary: `${params.channel} ${params.type} to ${params.recipientName}: ${dispatchResult.status}`,
  });

  return record;
}

export async function processDueScheduledNotifications(organizationId?: string) {
  const due = await prisma.notification.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: NotificationStatus.SCHEDULED,
      scheduledFor: { lte: new Date() },
    },
    take: 100,
  });

  let processed = 0;
  for (const n of due) {
    const res = await dispatchExternalProvider({
      channel: n.channel,
      recipientAddress: n.recipientAddress,
      subject: n.subject,
      message: n.message,
    });
    await prisma.notification.update({
      where: { id: n.id },
      data: {
        status: res.status,
        providerReference: res.providerReference ?? null,
        errorMessage: res.errorMessage ?? null,
        sentAt: res.sentAt ?? null,
      },
    });
    processed += 1;
  }
  return processed;
}

export async function listNotificationsAndTemplates(organizationId: string) {
  const [notifications, templates] = await Promise.all([
    prisma.notification.findMany({
      where: { organizationId },
      include: {
        tenant: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.notificationTemplate.findMany({
      where: { organizationId },
      orderBy: [{ type: "asc" }, { channel: "asc" }],
    }),
  ]);

  return {
    notifications,
    templates,
    providers: getProviderConfigurationStatus(),
  };
}
