import React from "react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requirePageAuth();

  const unreadNotifications = await prisma.notification.count({
    where: {
      organizationId: ctx.organization.id,
      channel: "IN_APP",
      isRead: false,
    },
  });

  return (
    <AppShell
      user={ctx.user}
      organization={ctx.organization}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </AppShell>
  );
}
