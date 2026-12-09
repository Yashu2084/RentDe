import { prisma } from "@/lib/prisma";
import { decimalToNumber, sumMoney } from "@/lib/utils/money";
import {
  addDaysIST,
  addMonthsIST,
  formatMonthYearIN,
  getMonthWindowIST,
  nowIST,
  startOfDayIST,
  toIST,
} from "@/lib/utils/date";
import { Prisma } from "@prisma/client";

export type DashboardRangeKey =
  | "current_month"
  | "previous_month"
  | "last_3_months"
  | "last_6_months"
  | "last_12_months"
  | "custom";

export function resolveDashboardDateRange(
  range: DashboardRangeKey = "current_month",
  customFrom?: string,
  customTo?: string
): { start: Date; end: Date; label: string } {
  const now = nowIST();
  const y = now.getFullYear();
  const m = now.getMonth();

  if (range === "previous_month") {
    const prev = toIST(addMonthsIST(now, -1));
    const w = getMonthWindowIST(prev.getFullYear(), prev.getMonth());
    return { start: w.start, end: w.end, label: formatMonthYearIN(w.start) };
  }
  if (range === "last_3_months") {
    const startW = toIST(addMonthsIST(now, -2));
    return {
      start: getMonthWindowIST(startW.getFullYear(), startW.getMonth()).start,
      end: getMonthWindowIST(y, m).end,
      label: "Last 3 Months",
    };
  }
  if (range === "last_6_months") {
    const startW = toIST(addMonthsIST(now, -5));
    return {
      start: getMonthWindowIST(startW.getFullYear(), startW.getMonth()).start,
      end: getMonthWindowIST(y, m).end,
      label: "Last 6 Months",
    };
  }
  if (range === "last_12_months") {
    const startW = toIST(addMonthsIST(now, -11));
    return {
      start: getMonthWindowIST(startW.getFullYear(), startW.getMonth()).start,
      end: getMonthWindowIST(y, m).end,
      label: "Last 12 Months",
    };
  }
  if (range === "custom" && customFrom && customTo) {
    return {
      start: startOfDayIST(customFrom),
      end: new Date(startOfDayIST(customTo).getTime() + 86399999),
      label: "Custom Range",
    };
  }

  const w = getMonthWindowIST(y, m);
  return { start: w.start, end: w.end, label: formatMonthYearIN(w.start) };
}

export async function getOwnerDashboardData(
  organizationId: string,
  options?: {
    range?: DashboardRangeKey;
    from?: string;
    to?: string;
    propertyId?: string;
  }
) {
  const propertyFilter =
    options?.propertyId && options.propertyId !== "ALL"
      ? options.propertyId
      : undefined;

  const { start, end, label } = resolveDashboardDateRange(
    options?.range ?? "current_month",
    options?.from,
    options?.to
  );

  const todayStart = startOfDayIST(new Date());
  const todayEnd = new Date(todayStart.getTime() + 86399999);
  const in30Days = addDaysIST(todayStart, 30);
  const in60Days = addDaysIST(todayStart, 60);

  const propWhere: Prisma.PropertyWhereInput = {
    organizationId,
    isActive: true,
    ...(propertyFilter ? { id: propertyFilter } : {}),
  };

  const unitWhere: Prisma.UnitWhereInput = {
    organizationId,
    ...(propertyFilter ? { propertyId: propertyFilter } : {}),
  };

  const [
    properties,
    units,
    tenantsByStatus,
    activeTenancies,
    periodInvoices,
    allOpenInvoices,
    periodPayments,
    dueTodayInvoices,
    overdueInvoices,
    upcomingMoveIns,
    upcomingMoveOuts,
    expiringAgreements,
    recentPayments,
    recentActivity,
    vacantUnitsList,
  ] = await Promise.all([
    prisma.property.findMany({
      where: propWhere,
      select: { id: true, name: true, city: true },
      orderBy: { name: "asc" },
    }),
    prisma.unit.findMany({
      where: unitWhere,
      select: { id: true, status: true, propertyId: true, unitNumber: true, defaultRent: true },
    }),
    prisma.tenant.groupBy({
      by: ["status"],
      where: { organizationId },
      _count: { _all: true },
    }),
    prisma.tenancy.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING"] },
      },
      select: { monthlyRent: true },
    }),
    prisma.rentInvoice.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        periodStart: { gte: start, lte: end },
        status: { notIn: ["CANCELLED", "WAIVED"] },
      },
      select: {
        totalAmount: true,
        paidAmount: true,
        outstandingAmount: true,
        periodStart: true,
        propertyId: true,
      },
    }),
    prisma.rentInvoice.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
        outstandingAmount: { gt: 0 },
      },
      select: {
        outstandingAmount: true,
        dueDate: true,
        status: true,
      },
    }),
    prisma.payment.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: "COMPLETED",
        paymentDate: { gte: start, lte: end },
      },
      select: {
        amountReceived: true,
        paymentDate: true,
        propertyId: true,
      },
    }),
    prisma.rentInvoice.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        dueDate: { gte: todayStart, lte: todayEnd },
        status: { in: ["UNPAID", "PARTIALLY_PAID"] },
      },
      include: {
        tenant: { select: { id: true, fullName: true, mobileNumber: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      take: 8,
    }),
    prisma.rentInvoice.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        outstandingAmount: { gt: 0 },
        status: { in: ["OVERDUE", "UNPAID", "PARTIALLY_PAID"] },
        dueDate: { lt: todayStart },
      },
      include: {
        tenant: { select: { id: true, fullName: true, mobileNumber: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 10,
    }),
    prisma.tenancy.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: "UPCOMING",
        moveInDate: { gte: todayStart, lte: in30Days },
      },
      include: {
        tenant: { select: { id: true, fullName: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { moveInDate: "asc" },
      take: 6,
    }),
    prisma.tenancy.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: { in: ["NOTICE_GIVEN", "VACATING"] },
      },
      include: {
        tenant: { select: { id: true, fullName: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { expectedMoveOutDate: "asc" },
      take: 6,
    }),
    prisma.agreement.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: { in: ["ACTIVE", "EXPIRING_SOON"] },
        endDate: { gte: todayStart, lte: in60Days },
      },
      include: {
        tenant: { select: { id: true, fullName: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { endDate: "asc" },
      take: 6,
    }),
    prisma.payment.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: "COMPLETED",
      },
      include: {
        tenant: { select: { id: true, fullName: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { paymentDate: "desc" },
      take: 6,
    }),
    prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.unit.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: "VACANT",
      },
      include: {
        property: { select: { id: true, name: true } },
      },
      take: 8,
    }),
  ]);

  const totalUnits = units.length;
  const occupiedUnits = units.filter((u) => u.status === "OCCUPIED").length;
  const vacantUnits = units.filter((u) => u.status === "VACANT").length;
  const occupancyRate =
    totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  const tenantStatusCounts = Object.fromEntries(
    tenantsByStatus.map((g) => [g.status, g._count._all])
  );

  const activeTenants = tenantStatusCounts.ACTIVE ?? 0;
  const upcomingTenants = tenantStatusCounts.UPCOMING ?? 0;
  const tenantsLeaving =
    (tenantStatusCounts.NOTICE_GIVEN ?? 0) + (tenantStatusCounts.VACATING ?? 0);

  // Expected rent: use generated period invoices if present, else active tenancies monthly rent
  const periodExpectedFromInvoices = sumMoney(
    periodInvoices.map((i) => i.totalAmount)
  );
  const recurringMonthlyExpected = sumMoney(
    activeTenancies.map((t) => t.monthlyRent)
  );
  const expectedRent =
    periodInvoices.length > 0
      ? decimalToNumber(periodExpectedFromInvoices)
      : decimalToNumber(recurringMonthlyExpected);

  const rentCollected = decimalToNumber(
    sumMoney(periodPayments.map((p) => p.amountReceived))
  );

  const pendingRent = decimalToNumber(
    sumMoney(allOpenInvoices.map((i) => i.outstandingAmount))
  );
  const overdueRent = decimalToNumber(
    sumMoney(
      allOpenInvoices
        .filter((i) => i.status === "OVERDUE" || i.dueDate < todayStart)
        .map((i) => i.outstandingAmount)
    )
  );

  const collectionRate =
    expectedRent > 0 ? Math.round((rentCollected / expectedRent) * 100) : 0;

  // Monthly trend chart (last 6 months in IST)
  const monthlySeries: Array<{
    month: string;
    expected: number;
    collected: number;
  }> = [];

  const sixMonthsAgo = toIST(addMonthsIST(nowIST(), -5));
  const trendStart = getMonthWindowIST(
    sixMonthsAgo.getFullYear(),
    sixMonthsAgo.getMonth()
  ).start;

  const [trendInvoices, trendPayments] = await Promise.all([
    prisma.rentInvoice.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        periodStart: { gte: trendStart },
        status: { notIn: ["CANCELLED", "WAIVED"] },
      },
      select: { periodStart: true, totalAmount: true },
    }),
    prisma.payment.findMany({
      where: {
        organizationId,
        ...(propertyFilter ? { propertyId: propertyFilter } : {}),
        status: "COMPLETED",
        paymentDate: { gte: trendStart },
      },
      select: { paymentDate: true, amountReceived: true },
    }),
  ]);

  for (let i = 5; i >= 0; i--) {
    const dt = toIST(addMonthsIST(nowIST(), -i));
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const labelStr = dt.toLocaleString("en-IN", { month: "short" });
    const exp = sumMoney(
      trendInvoices
        .filter((inv) => {
          const d = toIST(inv.periodStart);
          return d.getFullYear() === y && d.getMonth() === m;
        })
        .map((inv) => inv.totalAmount)
    );
    const col = sumMoney(
      trendPayments
        .filter((pay) => {
          const d = toIST(pay.paymentDate);
          return d.getFullYear() === y && d.getMonth() === m;
        })
        .map((pay) => pay.amountReceived)
    );
    monthlySeries.push({
      month: labelStr,
      expected: decimalToNumber(exp),
      collected: decimalToNumber(col),
    });
  }

  // Property-wise income chart
  const propertyIncome = properties.map((p) => {
    const col = sumMoney(
      periodPayments
        .filter((pay) => pay.propertyId === p.id)
        .map((pay) => pay.amountReceived)
    );
    const exp = sumMoney(
      periodInvoices
        .filter((inv) => inv.propertyId === p.id)
        .map((inv) => inv.totalAmount)
    );
    return {
      property: p.name,
      collected: decimalToNumber(col),
      expected: decimalToNumber(exp),
    };
  });

  return {
    rangeLabel: label,
    propertiesList: properties,
    kpis: {
      totalProperties: properties.length,
      totalUnits,
      occupiedUnits,
      vacantUnits,
      occupancyRate,
      activeTenants,
      upcomingTenants,
      tenantsLeaving,
      monthlyExpectedRent: expectedRent,
      rentCollected,
      pendingRent,
      overdueRent,
      collectionRate,
    },
    charts: {
      monthlySeries,
      propertyIncome,
    },
    sections: {
      dueTodayInvoices,
      overdueInvoices,
      upcomingMoveIns,
      upcomingMoveOuts,
      expiringAgreements,
      recentPayments,
      recentActivity,
      vacantUnitsList,
    },
  };
}

export async function globalWorkspaceSearch(
  organizationId: string,
  query: string
) {
  const q = query.trim();
  if (!q) {
    return {
      properties: [],
      units: [],
      tenants: [],
      payments: [],
      documents: [],
    };
  }

  const [properties, units, tenants, payments, documents] = await Promise.all([
    prisma.property.findMany({
      where: {
        organizationId,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
          { addressLine1: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, name: true, city: true, propertyType: true },
      take: 8,
    }),
    prisma.unit.findMany({
      where: {
        organizationId,
        unitNumber: { contains: q, mode: "insensitive" },
      },
      include: { property: { select: { id: true, name: true } } },
      take: 8,
    }),
    prisma.tenant.findMany({
      where: {
        organizationId,
        OR: [
          { fullName: { contains: q, mode: "insensitive" } },
          { mobileNumber: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      },
      select: { id: true, fullName: true, mobileNumber: true, status: true },
      take: 8,
    }),
    prisma.payment.findMany({
      where: {
        organizationId,
        OR: [
          { receiptNumber: { contains: q, mode: "insensitive" } },
          { transactionReference: { contains: q, mode: "insensitive" } },
        ],
      },
      include: { tenant: { select: { fullName: true } } },
      take: 8,
    }),
    prisma.document.findMany({
      where: {
        organizationId,
        name: { contains: q, mode: "insensitive" },
      },
      select: { id: true, name: true, category: true },
      take: 8,
    }),
  ]);

  return { properties, units, tenants, payments, documents };
}
