import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/services/audit.service";
import { addMoney, decimalToNumber, sumMoney } from "@/lib/utils/money";
import { Prisma, PropertyType, UnitStatus } from "@prisma/client";

export interface CreatePropertyInput {
  name: string;
  propertyType: PropertyType;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pinCode: string;
  description?: string | null;
  numberOfFloors: number;
  totalUnitsTarget: number;
  ownershipDetails?: string | null;
  notes?: string | null;
}

export async function listPropertiesWithMetrics(
  organizationId: string,
  filters?: { search?: string; type?: string }
) {
  const where: Prisma.PropertyWhereInput = {
    organizationId,
    isActive: true,
    ...(filters?.type && filters.type !== "ALL"
      ? { propertyType: filters.type as PropertyType }
      : {}),
    ...(filters?.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: "insensitive" } },
            { city: { contains: filters.search, mode: "insensitive" } },
            { addressLine1: { contains: filters.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const properties = await prisma.property.findMany({
    where,
    include: {
      units: {
        select: { id: true, status: true, defaultRent: true },
      },
      tenancies: {
        where: { status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING"] } },
        select: { id: true, monthlyRent: true },
      },
      rentInvoices: {
        where: { status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] } },
        select: { outstandingAmount: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return properties.map((p) => {
    const totalUnits = p.units.length;
    const occupiedUnits = p.units.filter((u) => u.status === "OCCUPIED").length;
    const vacantUnits = p.units.filter((u) => u.status === "VACANT").length;
    const maintenanceUnits = p.units.filter((u) => u.status === "MAINTENANCE").length;
    const occupancyRate =
      totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;
    const expectedMonthlyRent = sumMoney(p.tenancies.map((t) => t.monthlyRent));
    const outstandingRent = sumMoney(
      p.rentInvoices.map((inv) => inv.outstandingAmount)
    );

    return {
      ...p,
      metrics: {
        totalUnits,
        occupiedUnits,
        vacantUnits,
        maintenanceUnits,
        occupancyRate,
        expectedMonthlyRent: decimalToNumber(expectedMonthlyRent),
        outstandingRent: decimalToNumber(outstandingRent),
      },
    };
  });
}

export async function createProperty(
  organizationId: string,
  userId: string,
  input: CreatePropertyInput
) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { maxProperties: true },
  });
  if (!org) throw new ServiceError("Organization not found", 404);

  const count = await prisma.property.count({
    where: { organizationId, isActive: true },
  });
  if (count >= org.maxProperties) {
    throw new ServiceError(
      `Property limit (${org.maxProperties}) reached for your current subscription.`,
      403
    );
  }

  return prisma.$transaction(async (tx) => {
    const property = await tx.property.create({
      data: {
        organizationId,
        name: input.name,
        propertyType: input.propertyType,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 ?? null,
        city: input.city,
        state: input.state,
        pinCode: input.pinCode,
        description: input.description ?? null,
        numberOfFloors: input.numberOfFloors,
        totalUnitsTarget: input.totalUnitsTarget,
        ownershipDetails: input.ownershipDetails ?? null,
        notes: input.notes ?? null,
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "PROPERTY_CREATED",
        entityType: "Property",
        entityId: property.id,
        summary: `Created property ${property.name} (${property.city})`,
      },
      tx
    );

    return property;
  });
}

export async function getPropertyDashboard(
  organizationId: string,
  propertyId: string
) {
  const property = await prisma.property.findFirst({
    where: { id: propertyId, organizationId },
    include: {
      units: {
        orderBy: [{ floor: "asc" }, { unitNumber: "asc" }],
        include: {
          tenancies: {
            where: {
              status: { in: ["UPCOMING", "ACTIVE", "NOTICE_GIVEN", "VACATING"] },
            },
            include: {
              tenant: {
                select: {
                  id: true,
                  fullName: true,
                  mobileNumber: true,
                  status: true,
                },
              },
            },
            orderBy: { moveInDate: "desc" },
          },
        },
      },
      expenses: {
        orderBy: { expenseDate: "desc" },
        take: 10,
      },
    },
  });

  if (!property) {
    throw new ServiceError("Property not found", 404);
  }

  const [invoiceAgg, paymentAgg, expenseAgg, activeTenancies] =
    await Promise.all([
      prisma.rentInvoice.aggregate({
        where: {
          organizationId,
          propertyId,
          status: { notIn: ["CANCELLED", "WAIVED"] },
        },
        _sum: {
          totalAmount: true,
          paidAmount: true,
          outstandingAmount: true,
        },
      }),
      prisma.payment.aggregate({
        where: {
          organizationId,
          propertyId,
          status: "COMPLETED",
        },
        _sum: { amountReceived: true },
      }),
      prisma.expense.aggregate({
        where: { organizationId, propertyId },
        _sum: { amount: true },
      }),
      prisma.tenancy.findMany({
        where: {
          organizationId,
          propertyId,
          status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING"] },
        },
        include: {
          tenant: true,
          unit: { select: { id: true, unitNumber: true } },
        },
        orderBy: { moveInDate: "desc" },
      }),
    ]);

  const totalUnits = property.units.length;
  const occupiedUnits = property.units.filter((u) => u.status === "OCCUPIED").length;
  const vacantUnits = property.units.filter((u) => u.status === "VACANT").length;
  const maintenanceUnits = property.units.filter(
    (u) => u.status === "MAINTENANCE"
  ).length;
  const occupancyRate =
    totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  const expectedMonthlyRent = activeTenancies.reduce(
    (acc, t) => addMoney(acc, t.monthlyRent),
    new Prisma.Decimal(0)
  );

  return {
    property,
    metrics: {
      totalUnits,
      occupiedUnits,
      vacantUnits,
      maintenanceUnits,
      occupancyRate,
      expectedMonthlyRent: decimalToNumber(expectedMonthlyRent),
      totalBilledRent: decimalToNumber(invoiceAgg._sum.totalAmount),
      collectedRentalIncome: decimalToNumber(paymentAgg._sum.amountReceived),
      outstandingRent: decimalToNumber(invoiceAgg._sum.outstandingAmount),
      totalExpenses: decimalToNumber(expenseAgg._sum.amount),
    },
    currentTenants: activeTenancies,
  };
}

export async function updateProperty(
  organizationId: string,
  propertyId: string,
  userId: string,
  input: Partial<CreatePropertyInput>
) {
  const existing = await prisma.property.findFirst({
    where: { id: propertyId, organizationId },
  });
  if (!existing) {
    throw new ServiceError("Property not found", 404);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.property.update({
      where: { id: propertyId },
      data: input,
    });
    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "PROPERTY_UPDATED",
        entityType: "Property",
        entityId: propertyId,
        summary: `Updated property ${updated.name}`,
      },
      tx
    );
    return updated;
  });
}

export async function createUnit(
  organizationId: string,
  propertyId: string,
  userId: string,
  input: {
    unitNumber: string;
    floor: string;
    unitType: string;
    defaultRent: number;
    defaultDeposit: number;
    status: UnitStatus;
    allowSharedOccupancy: boolean;
    description?: string | null;
  }
) {
  const [property, org, unitCount] = await Promise.all([
    prisma.property.findFirst({ where: { id: propertyId, organizationId } }),
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { maxUnits: true },
    }),
    prisma.unit.count({ where: { organizationId } }),
  ]);

  if (!property) {
    throw new ServiceError("Property not found", 404);
  }
  if (org && unitCount >= org.maxUnits) {
    throw new ServiceError(
      `Unit limit (${org.maxUnits}) reached for your current subscription.`,
      403
    );
  }

  const duplicate = await prisma.unit.findUnique({
    where: {
      propertyId_unitNumber: {
        propertyId,
        unitNumber: input.unitNumber.trim(),
      },
    },
  });
  if (duplicate) {
    throw new ServiceError(
      `Unit ${input.unitNumber} already exists in ${property.name}`,
      409
    );
  }

  return prisma.$transaction(async (tx) => {
    const unit = await tx.unit.create({
      data: {
        organizationId,
        propertyId,
        unitNumber: input.unitNumber.trim(),
        floor: input.floor.trim(),
        unitType: input.unitType.trim(),
        defaultRent: new Prisma.Decimal(input.defaultRent.toFixed(2)),
        defaultDeposit: new Prisma.Decimal(input.defaultDeposit.toFixed(2)),
        status: input.status,
        allowSharedOccupancy: input.allowSharedOccupancy,
        description: input.description ?? null,
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "UNIT_CREATED",
        entityType: "Unit",
        entityId: unit.id,
        summary: `Added Unit ${unit.unitNumber} to ${property.name}`,
      },
      tx
    );

    return unit;
  });
}

export async function updateUnit(
  organizationId: string,
  unitId: string,
  userId: string,
  input: Partial<{
    unitNumber: string;
    floor: string;
    unitType: string;
    defaultRent: number;
    defaultDeposit: number;
    status: UnitStatus;
    allowSharedOccupancy: boolean;
    description?: string | null;
  }>
) {
  const unit = await prisma.unit.findFirst({
    where: { id: unitId, organizationId },
    include: {
      tenancies: {
        where: { status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING"] } },
        select: { id: true },
      },
    },
  });

  if (!unit) {
    throw new ServiceError("Unit not found", 404);
  }

  if (
    input.status &&
    input.status !== "OCCUPIED" &&
    unit.tenancies.length > 0
  ) {
    throw new ServiceError(
      "Cannot mark an occupied unit as Vacant/Maintenance/Inactive while an active tenancy exists. End the tenancy first.",
      400
    );
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.unit.update({
      where: { id: unitId },
      data: {
        ...(input.unitNumber !== undefined ? { unitNumber: input.unitNumber.trim() } : {}),
        ...(input.floor !== undefined ? { floor: input.floor.trim() } : {}),
        ...(input.unitType !== undefined ? { unitType: input.unitType.trim() } : {}),
        ...(input.defaultRent !== undefined
          ? { defaultRent: new Prisma.Decimal(input.defaultRent.toFixed(2)) }
          : {}),
        ...(input.defaultDeposit !== undefined
          ? { defaultDeposit: new Prisma.Decimal(input.defaultDeposit.toFixed(2)) }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.allowSharedOccupancy !== undefined
          ? { allowSharedOccupancy: input.allowSharedOccupancy }
          : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "UNIT_UPDATED",
        entityType: "Unit",
        entityId: unit.id,
        summary: `Updated Unit ${updated.unitNumber}`,
      },
      tx
    );

    return updated;
  });
}
