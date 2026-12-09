import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/services/audit.service";
import {
  addMoney,
  compareMoney,
  divMoney,
  minMoney,
  mulMoney,
  roundMoney,
  subMoney,
} from "@/lib/utils/money";
import {
  calendarDaysBetweenIST,
  computeDueDateForMonth,
  getBillingPeriodKey,
  getMonthWindowIST,
  startOfDayIST,
  toIST,
} from "@/lib/utils/date";
import {
  BillingFrequency,
  InvoiceStatus,
  Prisma,
  RentRevisionStatus,
} from "@prisma/client";

export function deriveInvoiceStatus(params: {
  totalAmount: Prisma.Decimal;
  paidAmount: Prisma.Decimal;
  waivedAmount: Prisma.Decimal;
  dueDate: Date;
  currentStatus?: InvoiceStatus;
  referenceNow?: Date;
}): InvoiceStatus {
  if (params.currentStatus === InvoiceStatus.CANCELLED) {
    return InvoiceStatus.CANCELLED;
  }
  const effectiveTotal = subMoney(params.totalAmount, params.waivedAmount);
  if (compareMoney(effectiveTotal, 0) <= 0) {
    return InvoiceStatus.WAIVED;
  }
  const outstanding = subMoney(effectiveTotal, params.paidAmount);
  if (compareMoney(outstanding, 0) <= 0) {
    return InvoiceStatus.PAID;
  }
  if (compareMoney(params.paidAmount, 0) > 0) {
    return InvoiceStatus.PARTIALLY_PAID;
  }
  const nowDay = startOfDayIST(params.referenceNow ?? new Date());
  const dueDay = startOfDayIST(params.dueDate);
  if (dueDay < nowDay) {
    return InvoiceStatus.OVERDUE;
  }
  return InvoiceStatus.UNPAID;
}

async function nextInvoiceNumber(
  tx: Prisma.TransactionClient,
  organizationId: string,
  year: number,
  month: number
) {
  const prefix = `INV-${year}${String(month).padStart(2, "0")}`;
  const count = await tx.rentInvoice.count({
    where: {
      organizationId,
      invoiceNumber: { startsWith: prefix },
    },
  });
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

export async function generateMonthlyInvoices(params: {
  organizationId: string;
  userId?: string | null;
  year: number;
  month: number; // 1..12
  tenancyId?: string;
}) {
  const { organizationId, year, month } = params;
  const monthIdx = month - 1;
  const { start: periodStart, end: periodEnd, daysInMonth } = getMonthWindowIST(
    year,
    monthIdx
  );

  const tenancies = await prisma.tenancy.findMany({
    where: {
      organizationId,
      ...(params.tenancyId ? { id: params.tenancyId } : {}),
      status: { in: ["UPCOMING", "ACTIVE", "NOTICE_GIVEN", "VACATING"] },
      moveInDate: { lte: periodEnd },
    },
    include: {
      tenant: { select: { id: true, fullName: true } },
      property: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
    },
  });

  const createdInvoices = [];
  const skippedTenancies: string[] = [];

  for (const tenancy of tenancies) {
    const billingPeriodKey = getBillingPeriodKey(
      periodStart,
      tenancy.billingFrequency
    );

    // Check quarterly/custom cadence
    if (tenancy.billingFrequency === BillingFrequency.QUARTERLY) {
      // Only bill if no invoice exists for this quarter key
    }

    const existing = await prisma.rentInvoice.findUnique({
      where: {
        tenancyId_billingPeriodKey: {
          tenancyId: tenancy.id,
          billingPeriodKey,
        },
      },
    });

    if (existing) {
      skippedTenancies.push(tenancy.id);
      continue;
    }

    const invoice = await prisma.$transaction(async (tx) => {
      // Apply any scheduled rent revisions effective on or before periodStart (or mid-cycle)
      const dueRevisions = await tx.rentRevision.findMany({
        where: {
          organizationId,
          tenancyId: tenancy.id,
          status: RentRevisionStatus.SCHEDULED,
          effectiveDate: { lte: periodEnd },
        },
        orderBy: { effectiveDate: "asc" },
      });

      let activeMonthlyRent = tenancy.monthlyRent;
      let isProrated = false;
      let prorationNote: string | null = null;
      let computedBaseRent = activeMonthlyRent;

      for (const rev of dueRevisions) {
        const effDay = startOfDayIST(rev.effectiveDate);
        const pStartDay = startOfDayIST(periodStart);

        if (effDay <= pStartDay) {
          activeMonthlyRent = rev.revisedRent;
          computedBaseRent = activeMonthlyRent;
          await tx.tenancy.update({
            where: { id: tenancy.id },
            data: { monthlyRent: rev.revisedRent },
          });
          await tx.rentRevision.update({
            where: { id: rev.id },
            data: { status: RentRevisionStatus.APPLIED, appliedAt: new Date() },
          });
        } else if (rev.prorationPolicy === "PRORATE_MID_CYCLE") {
          // Prorate days before effectiveDate at previousRent + days from effectiveDate at revisedRent
          const daysBefore = Math.max(
            0,
            calendarDaysBetweenIST(pStartDay, effDay)
          );
          const daysAfter = Math.max(0, daysInMonth - daysBefore);
          const beforePart = mulMoney(
            divMoney(rev.previousRent, daysInMonth),
            daysBefore
          );
          const afterPart = mulMoney(
            divMoney(rev.revisedRent, daysInMonth),
            daysAfter
          );
          computedBaseRent = roundMoney(addMoney(beforePart, afterPart));
          activeMonthlyRent = rev.revisedRent;
          isProrated = true;
          prorationNote = `Prorated mid-cycle rent revision (${daysBefore}d @ ₹${rev.previousRent} + ${daysAfter}d @ ₹${rev.revisedRent})`;
          await tx.tenancy.update({
            where: { id: tenancy.id },
            data: { monthlyRent: rev.revisedRent },
          });
          await tx.rentRevision.update({
            where: { id: rev.id },
            data: { status: RentRevisionStatus.APPLIED, appliedAt: new Date() },
          });
        }
      }

      // Check mid-month move-in proration
      const moveInIST = startOfDayIST(tenancy.moveInDate);
      const pStartIST = startOfDayIST(periodStart);
      if (
        !isProrated &&
        tenancy.billingFrequency === BillingFrequency.MONTHLY &&
        moveInIST > pStartIST &&
        toIST(moveInIST).getMonth() === monthIdx &&
        toIST(moveInIST).getFullYear() === year
      ) {
        const moveInDayNum = toIST(moveInIST).getDate();
        const billableDays = Math.max(1, daysInMonth - moveInDayNum + 1);
        computedBaseRent = roundMoney(
          mulMoney(divMoney(activeMonthlyRent, daysInMonth), billableDays)
        );
        isProrated = true;
        prorationNote = `Prorated move-in (${billableDays}/${daysInMonth} days)`;
      } else if (tenancy.billingFrequency === BillingFrequency.QUARTERLY && !isProrated) {
        computedBaseRent = mulMoney(activeMonthlyRent, 3);
      } else if (
        tenancy.billingFrequency === BillingFrequency.CUSTOM &&
        tenancy.customFrequencyMonths &&
        !isProrated
      ) {
        computedBaseRent = mulMoney(
          activeMonthlyRent,
          tenancy.customFrequencyMonths
        );
      }

      const additionalCharges = roundMoney(tenancy.additionalCharges);
      const totalAmount = addMoney(computedBaseRent, additionalCharges);
      const dueDate = computeDueDateForMonth(year, monthIdx, tenancy.rentDueDay);

      // Apply available advance credit if any
      const currentTenancy = await tx.tenancy.findUniqueOrThrow({
        where: { id: tenancy.id },
        select: { advanceCreditBalance: true },
      });
      const creditAvailable = roundMoney(currentTenancy.advanceCreditBalance);
      const creditToApply =
        compareMoney(creditAvailable, 0) > 0
          ? minMoney(creditAvailable, totalAmount)
          : new Prisma.Decimal(0);

      const paidAmount = creditToApply;
      const outstandingAmount = subMoney(totalAmount, paidAmount);
      const status = deriveInvoiceStatus({
        totalAmount,
        paidAmount,
        waivedAmount: new Prisma.Decimal(0),
        dueDate,
      });

      const invoiceNumber = await nextInvoiceNumber(
        tx,
        organizationId,
        year,
        month
      );

      const created = await tx.rentInvoice.create({
        data: {
          organizationId,
          tenancyId: tenancy.id,
          tenantId: tenancy.tenantId,
          propertyId: tenancy.propertyId,
          unitId: tenancy.unitId,
          invoiceNumber,
          billingPeriodKey,
          periodStart,
          periodEnd,
          dueDate,
          baseRent: computedBaseRent,
          additionalCharges,
          discountAmount: new Prisma.Decimal(0),
          waivedAmount: new Prisma.Decimal(0),
          totalAmount,
          paidAmount,
          outstandingAmount,
          status,
          isProrated,
          prorationNote,
        },
      });

      if (compareMoney(creditToApply, 0) > 0) {
        await tx.tenancy.update({
          where: { id: tenancy.id },
          data: {
            advanceCreditBalance: subMoney(creditAvailable, creditToApply),
          },
        });
      }

      await recordAuditLog(
        {
          organizationId,
          userId: params.userId ?? null,
          action: "INVOICE_GENERATED",
          entityType: "RentInvoice",
          entityId: created.id,
          summary: `Generated ${created.invoiceNumber} (${billingPeriodKey}) for ${tenancy.tenant.fullName} — ₹${totalAmount.toFixed(2)}`,
        },
        tx
      );

      return created;
    });

    createdInvoices.push(invoice);
  }

  return {
    createdCount: createdInvoices.length,
    skippedCount: skippedTenancies.length,
    invoices: createdInvoices,
  };
}

export async function listInvoices(
  organizationId: string,
  filters?: {
    status?: string;
    propertyId?: string;
    tenantId?: string;
    periodKey?: string;
  }
) {
  return prisma.rentInvoice.findMany({
    where: {
      organizationId,
      ...(filters?.status && filters.status !== "ALL"
        ? { status: filters.status as InvoiceStatus }
        : {}),
      ...(filters?.propertyId && filters.propertyId !== "ALL"
        ? { propertyId: filters.propertyId }
        : {}),
      ...(filters?.tenantId ? { tenantId: filters.tenantId } : {}),
      ...(filters?.periodKey ? { billingPeriodKey: filters.periodKey } : {}),
    },
    include: {
      tenant: { select: { id: true, fullName: true, mobileNumber: true } },
      property: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
    },
    orderBy: [{ dueDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function getInvoiceDetail(
  organizationId: string,
  invoiceId: string
) {
  const invoice = await prisma.rentInvoice.findFirst({
    where: { id: invoiceId, organizationId },
    include: {
      tenant: true,
      property: true,
      unit: true,
      tenancy: true,
      allocations: {
        include: {
          payment: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!invoice) {
    throw new ServiceError("Invoice not found", 404);
  }
  return invoice;
}

export async function adjustOrWaiveInvoice(
  organizationId: string,
  invoiceId: string,
  userId: string,
  input:
    | {
        action: "ADJUST";
        additionalCharges?: number;
        discountAmount?: number;
        notes?: string;
      }
    | { action: "WAIVE"; reason: string }
    | { action: "CANCEL"; reason: string }
) {
  const invoice = await prisma.rentInvoice.findFirst({
    where: { id: invoiceId, organizationId },
  });
  if (!invoice) throw new ServiceError("Invoice not found", 404);

  return prisma.$transaction(async (tx) => {
    if (input.action === "CANCEL") {
      if (compareMoney(invoice.paidAmount, 0) > 0) {
        throw new ServiceError(
          "Cannot cancel an invoice that has payments applied. Reverse the payments first.",
          400
        );
      }
      const updated = await tx.rentInvoice.update({
        where: { id: invoice.id },
        data: {
          status: InvoiceStatus.CANCELLED,
          outstandingAmount: new Prisma.Decimal(0),
          notes: input.reason,
        },
      });
      await recordAuditLog(
        {
          organizationId,
          userId,
          action: "INVOICE_CANCELLED",
          entityType: "RentInvoice",
          entityId: invoice.id,
          summary: `Cancelled invoice ${invoice.invoiceNumber}: ${input.reason}`,
        },
        tx
      );
      return updated;
    }

    if (input.action === "WAIVE") {
      const remaining = subMoney(invoice.totalAmount, invoice.paidAmount);
      const updated = await tx.rentInvoice.update({
        where: { id: invoice.id },
        data: {
          waivedAmount: addMoney(invoice.waivedAmount, remaining),
          outstandingAmount: new Prisma.Decimal(0),
          status:
            compareMoney(invoice.paidAmount, 0) > 0
              ? InvoiceStatus.PAID
              : InvoiceStatus.WAIVED,
          notes: input.reason,
        },
      });
      await recordAuditLog(
        {
          organizationId,
          userId,
          action: "INVOICE_WAIVED",
          entityType: "RentInvoice",
          entityId: invoice.id,
          summary: `Waived balance of ₹${remaining.toFixed(2)} on ${invoice.invoiceNumber}: ${input.reason}`,
        },
        tx
      );
      return updated;
    }

    const newCharges =
      input.additionalCharges !== undefined
        ? roundMoney(input.additionalCharges)
        : invoice.additionalCharges;
    const newDiscount =
      input.discountAmount !== undefined
        ? roundMoney(input.discountAmount)
        : invoice.discountAmount;
    const newTotal = subMoney(
      addMoney(invoice.baseRent, newCharges),
      newDiscount
    );
    if (compareMoney(newTotal, invoice.paidAmount) < 0) {
      throw new ServiceError(
        "Adjusted total cannot be less than amount already paid",
        400
      );
    }
    const newOutstanding = subMoney(
      subMoney(newTotal, invoice.waivedAmount),
      invoice.paidAmount
    );
    const newStatus = deriveInvoiceStatus({
      totalAmount: newTotal,
      paidAmount: invoice.paidAmount,
      waivedAmount: invoice.waivedAmount,
      dueDate: invoice.dueDate,
    });

    const updated = await tx.rentInvoice.update({
      where: { id: invoice.id },
      data: {
        additionalCharges: newCharges,
        discountAmount: newDiscount,
        totalAmount: newTotal,
        outstandingAmount: newOutstanding,
        status: newStatus,
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "INVOICE_ADJUSTED",
        entityType: "RentInvoice",
        entityId: invoice.id,
        summary: `Adjusted ${invoice.invoiceNumber} total to ₹${newTotal.toFixed(2)}`,
      },
      tx
    );
    return updated;
  });
}

export async function markOverdueInvoices(organizationId?: string) {
  const todayStart = startOfDayIST(new Date());
  const result = await prisma.rentInvoice.updateMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: InvoiceStatus.UNPAID,
      dueDate: { lt: todayStart },
      outstandingAmount: { gt: 0 },
    },
    data: {
      status: InvoiceStatus.OVERDUE,
    },
  });
  return result.count;
}
