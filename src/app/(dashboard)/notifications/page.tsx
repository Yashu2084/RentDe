import React from "react";
import { Bell } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listNotificationsAndTemplates } from "@/services/notification.service";
import { formatDateTimeIN } from "@/lib/utils/date";
import { PageHeader, EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import { NotificationsClient } from "@/components/notifications/notifications-client";

export default async function NotificationsPage() {
  const ctx = await requirePageAuth();
  const [{ notifications, templates, providers }, activeTenancies] =
    await Promise.all([
      listNotificationsAndTemplates(ctx.organization.id),
      prisma.tenancy.findMany({
        where: {
          organizationId: ctx.organization.id,
          status: { in: ["ACTIVE", "NOTICE_GIVEN", "UPCOMING"] },
        },
        include: {
          tenant: true,
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      }),
    ]);

  const tenantChoices = activeTenancies.map((t) => ({
    id: t.tenant.id,
    fullName: t.tenant.fullName,
    mobileNumber: t.tenant.mobileNumber,
    email: t.tenant.email,
    propertyName: t.property.name,
    unitNumber: t.unit.unitNumber,
    monthlyRent: t.monthlyRent.toString(),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Preview templates, send reminders over configured channels, and review delivery logs."
      />

      <NotificationsClient
        tenants={tenantChoices}
        templates={templates}
        providers={providers}
      />

      <Card>
        <CardHeader>
          <CardTitle>Notification Delivery Log ({notifications.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications sent yet"
              description="Use the composer above or automated daily reminders to notify tenants."
            />
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-col gap-1 border-b border-[#EAEAEA] pb-3 last:border-b-0 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#171717]">
                        {n.recipientName}
                      </span>
                      <Badge tone="neutral">{n.channel}</Badge>
                      <Badge tone={getStatusTone(n.status)}>{n.status}</Badge>
                    </div>
                    <p className="text-[#171717]">{n.message}</p>
                    {n.errorMessage ? (
                      <p className="text-[#B83A3A]">{n.errorMessage}</p>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-[#737373]">
                    {formatDateTimeIN(n.sentAt ?? n.scheduledFor ?? n.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
