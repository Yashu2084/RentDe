import React from "react";
import Link from "next/link";
import { Building2, Plus, MapPin, ArrowUpRight } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { listPropertiesWithMetrics } from "@/services/property.service";
import { formatINR } from "@/lib/utils/money";
import { PageHeader, EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; type?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;
  const properties = await listPropertiesWithMetrics(ctx.organization.id, {
    search: sp.search,
    type: sp.type,
  });

  const totals = properties.reduce(
    (acc, p) => {
      acc.units += p.metrics.totalUnits;
      acc.occupied += p.metrics.occupiedUnits;
      acc.expected += p.metrics.expectedMonthlyRent;
      acc.outstanding += p.metrics.outstandingRent;
      return acc;
    },
    { units: 0, occupied: 0, expected: 0, outstanding: 0 }
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Properties"
        description="Manage buildings, apartments, commercial complexes, and rental units."
        actions={
          <Link
            href="/properties/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
          >
            <Plus className="h-4 w-4" />
            Add Property
          </Link>
        }
      />

      {/* Portfolio Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Total Properties</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {properties.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Portfolio Units</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {totals.occupied} / {totals.units}
              <span className="ml-2 text-xs font-normal text-[#737373]">
                occupied
              </span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Expected Monthly Rent
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#176B52]">
              {formatINR(totals.expected)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Outstanding Rent
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#B83A3A]">
              {formatINR(totals.outstanding)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <form
        method="GET"
        className="flex flex-col gap-3 rounded-lg border border-[#EAEAEA] bg-white p-4 sm:flex-row sm:items-center"
      >
        <input
          type="search"
          name="search"
          defaultValue={sp.search ?? ""}
          placeholder="Search property name, city, or address..."
          className="h-9 flex-1 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm focus:border-[#176B52] focus:outline-none"
        />
        <select
          name="type"
          defaultValue={sp.type ?? "ALL"}
          className="h-9 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm focus:border-[#176B52] focus:outline-none"
        >
          <option value="ALL">All Types</option>
          <option value="APARTMENT">Apartment</option>
          <option value="INDEPENDENT_HOUSE">Independent House</option>
          <option value="RESIDENTIAL_BUILDING">Residential Building</option>
          <option value="COMMERCIAL_BUILDING">Commercial Building</option>
          <option value="SHOP">Shop</option>
          <option value="OFFICE">Office</option>
          <option value="PG">PG</option>
          <option value="HOSTEL">Hostel</option>
          <option value="OTHER">Other</option>
        </select>
        <button
          type="submit"
          className="h-9 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-4 text-sm font-medium text-[#171717] hover:bg-[#EAEAEA]/60"
        >
          Filter
        </button>
      </form>

      {properties.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No properties added yet"
          description="Add your first rental building, apartment, or commercial property to start creating units and assigning tenants."
          action={
            <Link
              href="/properties/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
            >
              <Plus className="h-4 w-4" />
              Add your first property
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <Card key={property.id} className="flex flex-col justify-between">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/properties/${property.id}`}
                      className="text-base font-semibold text-[#171717] hover:text-[#176B52]"
                    >
                      {property.name}
                    </Link>
                    <p className="mt-1 flex items-center gap-1 text-xs text-[#737373]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {property.city}, {property.state} — {property.pinCode}
                    </p>
                  </div>
                  <Badge tone="neutral">
                    {property.propertyType.replaceAll("_", " ")}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] p-3 text-center">
                  <div>
                    <p className="text-[11px] text-[#737373]">Units</p>
                    <p className="text-sm font-semibold tabular-nums text-[#171717]">
                      {property.metrics.totalUnits}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#737373]">Occupied</p>
                    <p className="text-sm font-semibold tabular-nums text-[#176B52]">
                      {property.metrics.occupiedUnits} ({property.metrics.occupancyRate}%)
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#737373]">Vacant</p>
                    <p className="text-sm font-semibold tabular-nums text-[#171717]">
                      {property.metrics.vacantUnits}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div>
                    <p className="text-[#737373]">Monthly Expected</p>
                    <p className="font-semibold tabular-nums text-[#171717]">
                      {formatINR(property.metrics.expectedMonthlyRent)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#737373]">Outstanding</p>
                    <p
                      className={`font-semibold tabular-nums ${
                        property.metrics.outstandingRent > 0
                          ? "text-[#B83A3A]"
                          : "text-[#171717]"
                      }`}
                    >
                      {formatINR(property.metrics.outstandingRent)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#EAEAEA] pt-3">
                  <Link
                    href={`/properties/${property.id}/units`}
                    className="text-xs font-medium text-[#4778A8] hover:underline"
                  >
                    Manage Units
                  </Link>
                  <Link
                    href={`/properties/${property.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#176B52] hover:underline"
                  >
                    Property Dashboard
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
