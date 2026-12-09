import React from "react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/empty-state";
import { ReportsClient } from "@/components/reports/reports-client";

export default async function ReportsPage() {
  const ctx = await requirePageAuth();
  const properties = await prisma.property.findMany({
    where: { organizationId: ctx.organization.id, isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial & Operational Reports"
        description="Generate real-time accounting reports and export to PDF, Excel, or CSV."
      />
      <ReportsClient properties={properties} />
    </div>
  );
}
