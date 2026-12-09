import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/empty-state";
import { NewTenantForm } from "@/components/tenants/new-tenant-form";

export default async function NewTenantPage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;

  const properties = await prisma.property.findMany({
    where: { organizationId: ctx.organization.id, isActive: true },
    include: {
      units: {
        orderBy: [{ floor: "asc" }, { unitNumber: "asc" }],
      },
    },
    orderBy: { name: "asc" },
  });

  const serialized = properties.map((p) => ({
    id: p.id,
    name: p.name,
    units: p.units.map((u) => ({
      id: u.id,
      unitNumber: u.unitNumber,
      defaultRent: u.defaultRent.toString(),
      defaultDeposit: u.defaultDeposit.toString(),
      status: u.status,
      allowSharedOccupancy: u.allowSharedOccupancy,
    })),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tenants
        </Link>
      </div>

      <PageHeader
        title="Register New Tenant"
        description="Add personal details, identification, and assign a rental unit."
      />

      <NewTenantForm
        properties={serialized}
        defaultPropertyId={sp.propertyId}
      />
    </div>
  );
}
