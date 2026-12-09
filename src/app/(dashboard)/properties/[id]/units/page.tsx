import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/empty-state";
import { UnitsManager } from "@/components/properties/units-manager";

export default async function PropertyUnitsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth();
  const { id } = await params;

  const property = await prisma.property.findFirst({
    where: { id, organizationId: ctx.organization.id },
    include: {
      units: {
        orderBy: [{ floor: "asc" }, { unitNumber: "asc" }],
        include: {
          tenancies: {
            where: { status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING"] } },
            include: { tenant: { select: { fullName: true } } },
            take: 1,
          },
        },
      },
    },
  });

  if (!property) {
    notFound();
  }

  const serializedUnits = property.units.map((u) => ({
    id: u.id,
    unitNumber: u.unitNumber,
    floor: u.floor,
    unitType: u.unitType,
    defaultRent: u.defaultRent.toString(),
    defaultDeposit: u.defaultDeposit.toString(),
    status: u.status,
    allowSharedOccupancy: u.allowSharedOccupancy,
    tenantName: u.tenancies[0]?.tenant.fullName ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href={`/properties/${property.id}`}
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {property.name}
        </Link>
      </div>

      <PageHeader
        title={`${property.name} — Units`}
        description="Configure unit numbers, floors, default monthly rent, and occupancy status."
      />

      <UnitsManager propertyId={property.id} initialUnits={serializedUnits} />
    </div>
  );
}
