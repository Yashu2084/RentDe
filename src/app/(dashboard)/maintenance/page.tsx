import React from "react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listMaintenanceRequests } from "@/services/operations.service";
import { PageHeader } from "@/components/ui/empty-state";
import { MaintenanceClient } from "@/components/operations/maintenance-client";

export default async function MaintenancePage() {
  const ctx = await requirePageAuth();

  const [properties, tickets] = await Promise.all([
    prisma.property.findMany({
      where: { organizationId: ctx.organization.id, isActive: true },
      include: {
        units: {
          select: { id: true, unitNumber: true },
          orderBy: { unitNumber: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    listMaintenanceRequests(ctx.organization.id),
  ]);

  const serializedTickets = tickets.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    assignedTo: t.assignedTo,
    estimatedCost: t.estimatedCost ? t.estimatedCost.toString() : null,
    reportedAt: t.reportedAt.toISOString(),
    propertyName: t.property.name,
    unitNumber: t.unit?.unitNumber ?? null,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Requests"
        description="Track property repairs, assign vendors, and resolve unit issues."
      />
      <MaintenanceClient properties={properties} tickets={serializedTickets} />
    </div>
  );
}
