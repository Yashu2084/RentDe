import React from "react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/empty-state";
import { SettingsClient } from "@/components/operations/settings-client";

export default async function SettingsPage() {
  const ctx = await requirePageAuth();
  const org = await prisma.organization.findUniqueOrThrow({
    where: { id: ctx.organization.id },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace & Account Settings"
        description="Configure organization branding, Indian locale defaults (INR · IST · DD/MM/YYYY), and account security."
      />
      <SettingsClient user={ctx.user} organization={org} />
    </div>
  );
}
