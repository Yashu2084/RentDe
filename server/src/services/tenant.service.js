const {
  BillingFrequency,
  Prisma,
  SecurityDepositStatus,
  TenancyStatus,
  TenantStatus,
  UnitStatus,
} = require("@prisma/client");
const { prisma } = require("../config/database");
const { ServiceError } = require("../utils/api-response");
const { recordAuditLog } = require("./audit.service");
const {
  addMoney,
  compareMoney,
  decimalToNumber,
  roundMoney,
  subMoney,
  sumMoney,
} = require("../utils/money");
const { startOfDayIST } = require("../utils/date");

function deriveInitialTenancyStatus(moveInDate) {
  const todayStart = startOfDayIST(new Date());
  const moveInStart = startOfDayIST(moveInDate);
  return moveInStart > todayStart
    ? TenancyStatus.UPCOMING
    : TenancyStatus.ACTIVE;
}

async function createTenancyInternal(tx, organizationId, userId, input) {
  const [tenant, unit] = await Promise.all([
    tx.tenant.findFirst({
      where: { id: input.tenantId, organizationId },
    }),
    tx.unit.findFirst({
      where: { id: input.unitId, propertyId: input.propertyId, organizationId },
      include: {
        property: { select: { id: true, name: true } },
        tenancies: {
          where: {
            status: {
              in: ["UPCOMING", "ACTIVE", "NOTICE_GIVEN", "VACATING"],
            },
          },
          select: { id: true, status: true, moveInDate: true },
        },
      },
    }),
  ]);

  if (!tenant) throw new ServiceError("Tenant not found in workspace", 404);
  if (!unit)
    throw new ServiceError("Unit not found for selected property", 404);
  if (
    unit.status === UnitStatus.INACTIVE ||
    unit.status === UnitStatus.MAINTENANCE
  ) {
    throw new ServiceError(
      `Unit ${unit.unitNumber} is currently marked as ${unit.status} and cannot be assigned.`,
      400
    );
  }

  if (unit.tenancies.length > 0 && !unit.allowSharedOccupancy) {
    throw new ServiceError(
      `Unit ${unit.unitNumber} already has an active or upcoming tenancy. Enable shared occupancy on the unit or end the existing tenancy first.`,
      409
    );
  }

  const moveInDate = new Date(input.moveInDate);
  if (Number.isNaN(moveInDate.getTime())) {
    throw new ServiceError("Invalid move-in date", 400);
  }

  const initialStatus = deriveInitialTenancyStatus(moveInDate);
  const depositAmount = roundMoney(input.securityDepositAmount ?? 0);
  const depositCollected = input.depositCollected ?? true;

  const agreementStart = input.agreementStartDate
    ? new Date(input.agreementStartDate)
    : null;
  const agreementEnd = input.agreementEndDate
    ? new Date(input.agreementEndDate)
    : null;

  if (agreementStart && agreementEnd && agreementEnd <= agreementStart) {
    throw new ServiceError(
      "Agreement end date must be after the agreement start date",
      400
    );
  }

  const tenancy = await tx.tenancy.create({
    data: {
      organizationId,
      propertyId: input.propertyId,
      unitId: input.unitId,
      tenantId: input.tenantId,
      status: initialStatus,
      monthlyRent: roundMoney(input.monthlyRent),
      additionalCharges: roundMoney(input.additionalCharges ?? 0),
      securityDepositAmount: depositAmount,
      rentDueDay: input.rentDueDay ?? 5,
      billingFrequency: input.billingFrequency ?? BillingFrequency.MONTHLY,
      customFrequencyMonths: input.customFrequencyMonths ?? null,
      occupantsCount: input.occupantsCount ?? 1,
      moveInDate,
      agreementStartDate: agreementStart,
      agreementEndDate: agreementEnd,
      notes: input.notes ?? null,
    },
  });

  await tx.securityDeposit.create({
    data: {
      organizationId,
      tenancyId: tenancy.id,
      expectedAmount: depositAmount,
      heldAmount: depositCollected ? depositAmount : new Prisma.Decimal(0),
      status:
        compareMoney(depositAmount, 0) === 0
          ? SecurityDepositStatus.PENDING
          : depositCollected
            ? SecurityDepositStatus.HELD
            : SecurityDepositStatus.PENDING,
      collectedDate:
        depositCollected && compareMoney(depositAmount, 0) > 0
          ? moveInDate
          : null,
    },
  });

  if (agreementStart && agreementEnd) {
    await tx.agreement.create({
      data: {
        organizationId,
        tenancyId: tenancy.id,
        tenantId: tenant.id,
        propertyId: unit.property.id,
        unitId: unit.id,
        title: `${unit.property.name} — Unit ${unit.unitNumber} Rental Agreement`,
        startDate: agreementStart,
        endDate: agreementEnd,
        status: "ACTIVE",
      },
    });
  }

  if (initialStatus === TenancyStatus.ACTIVE) {
    await tx.unit.update({
      where: { id: unit.id },
      data: { status: UnitStatus.OCCUPIED },
    });
    await tx.tenant.update({
      where: { id: tenant.id },
      data: { status: TenantStatus.ACTIVE },
    });
  } else {
    await tx.tenant.update({
      where: { id: tenant.id },
      data: { status: TenantStatus.UPCOMING },
    });
  }

  await recordAuditLog(
    {
      organizationId,
      userId,
      action: "TENANCY_CREATED",
      entityType: "Tenancy",
      entityId: tenancy.id,
      summary: `Assigned ${tenant.fullName} to ${unit.property.name} Unit ${unit.unitNumber} (${initialStatus})`,
    },
    tx
  );

  return tenancy;
}

async function registerTenant(organizationId, userId, input) {
  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        organizationId,
        fullName: input.fullName.trim(),
        mobileNumber: input.mobileNumber.trim(),
        email: input.email?.trim() || null,
        permanentAddress: input.permanentAddress?.trim() || null,
        emergencyName: input.emergencyName?.trim() || null,
        emergencyPhone: input.emergencyPhone?.trim() || null,
        idType: input.idType?.trim() || null,
        idReference: input.idReference?.trim() || null,
        whatsappOptIn: input.whatsappOptIn ?? true,
        smsOptIn: input.smsOptIn ?? true,
        emailOptIn: input.emailOptIn ?? true,
        notes: input.notes?.trim() || null,
        status: input.tenancy ? TenantStatus.ACTIVE : TenantStatus.UPCOMING,
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "TENANT_REGISTERED",
        entityType: "Tenant",
        entityId: tenant.id,
        summary: `Registered tenant ${tenant.fullName}`,
      },
      tx
    );

    let tenancy = null;
    if (input.tenancy) {
      tenancy = await createTenancyInternal(tx, organizationId, userId, {
        ...input.tenancy,
        tenantId: tenant.id,
      });
    }

    return { tenant, tenancy };
  });
}

async function createTenancy(organizationId, userId, input) {
  return prisma.$transaction((tx) =>
    createTenancyInternal(tx, organizationId, userId, input)
  );
}

async function listTenants(organizationId, filters = {}) {
  const tenants = await prisma.tenant.findMany({
    where: {
      organizationId,
      ...(filters?.status && filters.status !== "ALL"
        ? { status: filters.status }
        : {}),
      ...(filters?.search
        ? {
            OR: [
              { fullName: { contains: filters.search, mode: "insensitive" } },
              {
                mobileNumber: {
                  contains: filters.search,
                  mode: "insensitive",
                },
              },
              { email: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      tenancies: {
        orderBy: { createdAt: "desc" },
        include: {
          property: { select: { id: true, name: true } },
          unit: { select: { id: true, unitNumber: true } },
        },
      },
      rentInvoices: {
        where: { status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] } },
        select: { outstandingAmount: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return tenants.map((t) => {
    const activeTenancy =
      t.tenancies.find((ten) =>
        ["ACTIVE", "NOTICE_GIVEN", "VACATING", "UPCOMING"].includes(ten.status)
      ) ??
      t.tenancies[0] ??
      null;
    const outstandingBalance = sumMoney(
      t.rentInvoices.map((inv) => inv.outstandingAmount)
    );
    return {
      ...t,
      activeTenancy,
      outstandingBalance: decimalToNumber(outstandingBalance),
    };
  });
}

async function getTenantProfile(organizationId, tenantId) {
  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, organizationId },
    include: {
      tenancies: {
        orderBy: { moveInDate: "desc" },
        include: {
          property: true,
          unit: true,
          securityDeposit: true,
          rentRevisions: { orderBy: { effectiveDate: "desc" } },
        },
      },
      rentInvoices: {
        orderBy: { dueDate: "desc" },
        include: {
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      },
      payments: {
        orderBy: { paymentDate: "desc" },
        include: {
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      },
      agreements: { orderBy: { endDate: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      notifications: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!tenant) {
    throw new ServiceError("Tenant not found", 404);
  }

  const outstandingBalance = sumMoney(
    tenant.rentInvoices
      .filter((i) => ["UNPAID", "PARTIALLY_PAID", "OVERDUE"].includes(i.status))
      .map((i) => i.outstandingAmount)
  );

  const activityLogs = await prisma.auditLog.findMany({
    where: {
      organizationId,
      OR: [
        { entityType: "Tenant", entityId: tenant.id },
        {
          entityType: "Tenancy",
          entityId: { in: tenant.tenancies.map((t) => t.id) },
        },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return {
    tenant,
    outstandingBalance: decimalToNumber(outstandingBalance),
    activityLogs,
  };
}

async function updateTenant(organizationId, tenantId, input) {
  const existing = await prisma.tenant.findFirst({
    where: { id: tenantId, organizationId },
  });
  if (!existing) throw new ServiceError("Tenant not found", 404);

  return prisma.tenant.update({
    where: { id: tenantId },
    data: {
      ...input,
      email: input.email === "" ? null : input.email,
    },
  });
}

async function listTenancies(organizationId, filters = {}) {
  return prisma.tenancy.findMany({
    where: {
      organizationId,
      ...(filters?.status && filters.status !== "ALL"
        ? { status: filters.status }
        : {}),
      ...(filters?.propertyId && filters.propertyId !== "ALL"
        ? { propertyId: filters.propertyId }
        : {}),
    },
    include: {
      tenant: { select: { id: true, fullName: true, mobileNumber: true } },
      property: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
      securityDeposit: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

async function getTenancyDetail(organizationId, tenancyId) {
  const tenancy = await prisma.tenancy.findFirst({
    where: { id: tenancyId, organizationId },
    include: {
      tenant: true,
      property: true,
      unit: true,
      securityDeposit: true,
      rentRevisions: { orderBy: { effectiveDate: "desc" } },
      rentInvoices: { orderBy: { dueDate: "desc" } },
      payments: { orderBy: { paymentDate: "desc" } },
      agreements: { orderBy: { endDate: "desc" } },
    },
  });

  if (!tenancy) throw new ServiceError("Tenancy not found", 404);
  return tenancy;
}

async function transitionTenancyLifecycle(
  organizationId,
  tenancyId,
  userId,
  input
) {
  const tenancy = await prisma.tenancy.findFirst({
    where: { id: tenancyId, organizationId },
    include: {
      tenant: true,
      unit: true,
      property: true,
      securityDeposit: true,
    },
  });

  if (!tenancy) throw new ServiceError("Tenancy not found", 404);

  return prisma.$transaction(async (tx) => {
    if (input.action === "ACTIVATE_MOVE_IN") {
      if (tenancy.status !== TenancyStatus.UPCOMING) {
        throw new ServiceError(
          "Only UPCOMING tenancies can be activated",
          400
        );
      }

      const updated = await tx.tenancy.update({
        where: { id: tenancy.id },
        data: {
          status: TenancyStatus.ACTIVE,
          ...(input.moveInDate
            ? { moveInDate: new Date(input.moveInDate) }
            : {}),
        },
      });
      await tx.unit.update({
        where: { id: tenancy.unitId },
        data: { status: UnitStatus.OCCUPIED },
      });
      await tx.tenant.update({
        where: { id: tenancy.tenantId },
        data: { status: TenantStatus.ACTIVE },
      });

      await recordAuditLog(
        {
          organizationId,
          userId,
          action: "TENANCY_ACTIVATED",
          entityType: "Tenancy",
          entityId: tenancy.id,
          summary: `${tenancy.tenant.fullName} moved into ${tenancy.property.name} Unit ${tenancy.unit.unitNumber}`,
        },
        tx
      );
      return updated;
    }

    if (input.action === "RECORD_NOTICE") {
      if (tenancy.status === TenancyStatus.ENDED) {
        throw new ServiceError(
          "Cannot record notice on an ended tenancy",
          400
        );
      }
      const updated = await tx.tenancy.update({
        where: { id: tenancy.id },
        data: {
          status: TenancyStatus.NOTICE_GIVEN,
          noticeGivenDate: new Date(input.noticeGivenDate),
          expectedMoveOutDate: new Date(input.expectedMoveOutDate),
          ...(input.notes ? { notes: input.notes } : {}),
        },
      });
      await tx.tenant.update({
        where: { id: tenancy.tenantId },
        data: { status: TenantStatus.NOTICE_GIVEN },
      });
      await recordAuditLog(
        {
          organizationId,
          userId,
          action: "TENANCY_NOTICE_GIVEN",
          entityType: "Tenancy",
          entityId: tenancy.id,
          summary: `Notice recorded for ${tenancy.tenant.fullName} (expected move-out ${input.expectedMoveOutDate})`,
        },
        tx
      );
      return updated;
    }

    if (input.action === "MARK_VACATING") {
      if (tenancy.status === TenancyStatus.ENDED) {
        throw new ServiceError("Tenancy has already ended", 400);
      }
      const updated = await tx.tenancy.update({
        where: { id: tenancy.id },
        data: {
          status: TenancyStatus.VACATING,
          ...(input.expectedMoveOutDate
            ? { expectedMoveOutDate: new Date(input.expectedMoveOutDate) }
            : {}),
        },
      });
      await tx.tenant.update({
        where: { id: tenancy.tenantId },
        data: { status: TenantStatus.VACATING },
      });
      return updated;
    }

    if (tenancy.status === TenancyStatus.ENDED) {
      throw new ServiceError("Tenancy is already ended", 400);
    }

    const actualMoveOut = new Date(input.actualMoveOutDate);
    const held =
      tenancy.securityDeposit?.heldAmount ?? tenancy.securityDepositAmount;
    const deducted = roundMoney(input.depositDeductedAmount);
    const refunded = roundMoney(input.depositRefundedAmount);
    const totalSettled = addMoney(deducted, refunded);

    if (compareMoney(totalSettled, held) > 0) {
      throw new ServiceError(
        `Deposit deductions + refund (${totalSettled.toFixed(2)}) cannot exceed held deposit (${roundMoney(held).toFixed(2)})`,
        400
      );
    }

    const depositStatus =
      compareMoney(held, 0) === 0
        ? SecurityDepositStatus.REFUNDED
        : compareMoney(refunded, 0) === 0 && compareMoney(deducted, held) === 0
          ? SecurityDepositStatus.FORFEITED
          : compareMoney(deducted, 0) > 0
            ? SecurityDepositStatus.PARTIALLY_REFUNDED
            : SecurityDepositStatus.REFUNDED;

    if (tenancy.securityDeposit) {
      await tx.securityDeposit.update({
        where: { id: tenancy.securityDeposit.id },
        data: {
          deductedAmount: deducted,
          refundedAmount: refunded,
          status: depositStatus,
          settledDate: actualMoveOut,
          deductionBreakdown: {
            finalRentAdjustment: input.finalRentAdjustment,
            utilityAdjustment: input.utilityAdjustment,
            reason: input.deductionReason ?? null,
            remainingBalance: decimalToNumber(subMoney(held, totalSettled)),
          },
          settlementNotes: input.settlementNotes ?? null,
        },
      });
    }

    const updated = await tx.tenancy.update({
      where: { id: tenancy.id },
      data: {
        status: TenancyStatus.ENDED,
        actualMoveOutDate: actualMoveOut,
        finalSettlementAt: new Date(),
        finalSettlementNotes: input.settlementNotes ?? null,
      },
    });

    await tx.agreement.updateMany({
      where: {
        tenancyId: tenancy.id,
        status: { in: ["ACTIVE", "EXPIRING_SOON"] },
      },
      data: { status: "TERMINATED" },
    });

    const remainingUnitTenancies = await tx.tenancy.count({
      where: {
        unitId: tenancy.unitId,
        id: { not: tenancy.id },
        status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING"] },
      },
    });

    if (remainingUnitTenancies === 0) {
      await tx.unit.update({
        where: { id: tenancy.unitId },
        data: { status: UnitStatus.VACANT },
      });
    }

    const remainingTenantTenancies = await tx.tenancy.count({
      where: {
        tenantId: tenancy.tenantId,
        id: { not: tenancy.id },
        status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING", "UPCOMING"] },
      },
    });

    if (remainingTenantTenancies === 0) {
      await tx.tenant.update({
        where: { id: tenancy.tenantId },
        data: { status: TenantStatus.VACATED },
      });
    }

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "TENANCY_ENDED_SETTLED",
        entityType: "Tenancy",
        entityId: tenancy.id,
        summary: `Completed move-out for ${tenancy.tenant.fullName} from Unit ${tenancy.unit.unitNumber}. Deposit deducted: ₹${deducted.toFixed(2)}, refunded: ₹${refunded.toFixed(2)}`,
      },
      tx
    );

    return updated;
  });
}

module.exports = {
  createTenancyInternal,
  registerTenant,
  createTenancy,
  listTenants,
  getTenantProfile,
  updateTenant,
  listTenancies,
  getTenancyDetail,
  transitionTenancyLifecycle,
};
