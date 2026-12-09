import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/utils/api-response";
import { recordAuditLog } from "@/services/audit.service";
import { deriveInvoiceStatus } from "@/services/rent.service";
import {
  addMoney,
  compareMoney,
  formatINR,
  minMoney,
  roundMoney,
  subMoney,
  sumMoney,
} from "@/lib/utils/money";
import { formatDateIN, toIST } from "@/lib/utils/date";
import { PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";

async function nextReceiptNumber(
  tx: Prisma.TransactionClient,
  organizationId: string,
  paymentDate: Date
) {
  const d = toIST(paymentDate);
  const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `RCPT-${ym}`;
  const count = await tx.payment.count({
    where: { organizationId, receiptNumber: { startsWith: prefix } },
  });
  return `${prefix}-${String(count + 1).padStart(4, "0")}`;
}

export async function recordPayment(
  organizationId: string,
  userId: string,
  input: {
    tenancyId: string;
    amountReceived: number;
    paymentDate: string | Date;
    paymentMethod: PaymentMethod;
    transactionReference?: string | null;
    notes?: string | null;
    allocations?: Array<{ invoiceId: string; amount: number }>;
  }
) {
  const amountReceived = roundMoney(input.amountReceived);
  if (compareMoney(amountReceived, 0) <= 0) {
    throw new ServiceError("Payment amount must be greater than zero", 400);
  }

  const paymentDate = new Date(input.paymentDate);
  if (Number.isNaN(paymentDate.getTime())) {
    throw new ServiceError("Invalid payment date", 400);
  }

  return prisma.$transaction(async (tx) => {
    const tenancy = await tx.tenancy.findFirst({
      where: { id: input.tenancyId, organizationId },
      include: {
        tenant: { select: { id: true, fullName: true } },
        property: { select: { id: true, name: true } },
        unit: { select: { id: true, unitNumber: true } },
      },
    });
    if (!tenancy) {
      throw new ServiceError("Tenancy not found", 404);
    }

    // Determine allocations (explicit or FIFO across open invoices)
    const plannedAllocations: Array<{ invoiceId: string; amount: Prisma.Decimal }> = [];

    if (input.allocations && input.allocations.length > 0) {
      let requestedTotal = new Prisma.Decimal(0);
      for (const item of input.allocations) {
        const amt = roundMoney(item.amount);
        if (compareMoney(amt, 0) <= 0) {
          throw new ServiceError("Allocation amount must be positive", 400);
        }
        requestedTotal = addMoney(requestedTotal, amt);
        plannedAllocations.push({ invoiceId: item.invoiceId, amount: amt });
      }
      if (compareMoney(requestedTotal, amountReceived) > 0) {
        throw new ServiceError(
          "Total allocated amount cannot exceed payment amount received",
          400
        );
      }
    } else {
      const openInvoices = await tx.rentInvoice.findMany({
        where: {
          organizationId,
          tenancyId: tenancy.id,
          status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
          outstandingAmount: { gt: 0 },
        },
        orderBy: [{ periodStart: "asc" }, { dueDate: "asc" }],
      });

      let remainingToAllocate = amountReceived;
      for (const inv of openInvoices) {
        if (compareMoney(remainingToAllocate, 0) <= 0) break;
        const alloc = minMoney(remainingToAllocate, inv.outstandingAmount);
        if (compareMoney(alloc, 0) > 0) {
          plannedAllocations.push({ invoiceId: inv.id, amount: alloc });
          remainingToAllocate = subMoney(remainingToAllocate, alloc);
        }
      }
    }

    const allocatedTotal = plannedAllocations.reduce(
      (acc, a) => addMoney(acc, a.amount),
      new Prisma.Decimal(0)
    );
    const advanceAmount = subMoney(amountReceived, allocatedTotal);
    const receiptNumber = await nextReceiptNumber(
      tx,
      organizationId,
      paymentDate
    );

    const payment = await tx.payment.create({
      data: {
        organizationId,
        tenancyId: tenancy.id,
        tenantId: tenancy.tenantId,
        propertyId: tenancy.propertyId,
        unitId: tenancy.unitId,
        receiptNumber,
        amountReceived,
        allocatedAmount: allocatedTotal,
        advanceAmount,
        paymentDate,
        paymentMethod: input.paymentMethod,
        transactionReference: input.transactionReference?.trim() || null,
        notes: input.notes?.trim() || null,
        status: PaymentStatus.COMPLETED,
        recordedByUserId: userId,
      },
    });

    for (const alloc of plannedAllocations) {
      const inv = await tx.rentInvoice.findFirst({
        where: { id: alloc.invoiceId, organizationId, tenancyId: tenancy.id },
      });
      if (!inv) {
        throw new ServiceError("Allocated invoice not found for tenancy", 404);
      }
      if (compareMoney(alloc.amount, inv.outstandingAmount) > 0) {
        throw new ServiceError(
          `Allocation ₹${alloc.amount.toFixed(2)} exceeds outstanding balance ₹${inv.outstandingAmount.toFixed(2)} for ${inv.invoiceNumber}`,
          400
        );
      }

      await tx.paymentAllocation.create({
        data: {
          organizationId,
          paymentId: payment.id,
          invoiceId: inv.id,
          amount: alloc.amount,
        },
      });

      const newPaid = addMoney(inv.paidAmount, alloc.amount);
      const effectiveTotal = subMoney(inv.totalAmount, inv.waivedAmount);
      const newOutstanding = subMoney(effectiveTotal, newPaid);
      const newStatus = deriveInvoiceStatus({
        totalAmount: inv.totalAmount,
        paidAmount: newPaid,
        waivedAmount: inv.waivedAmount,
        dueDate: inv.dueDate,
      });

      await tx.rentInvoice.update({
        where: { id: inv.id },
        data: {
          paidAmount: newPaid,
          outstandingAmount: newOutstanding,
          status: newStatus,
        },
      });
    }

    if (compareMoney(advanceAmount, 0) > 0) {
      await tx.tenancy.update({
        where: { id: tenancy.id },
        data: {
          advanceCreditBalance: addMoney(
            tenancy.advanceCreditBalance,
            advanceAmount
          ),
        },
      });
    }

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "PAYMENT_RECORDED",
        entityType: "Payment",
        entityId: payment.id,
        summary: `Recorded payment ${payment.receiptNumber} of ₹${amountReceived.toFixed(2)} from ${tenancy.tenant.fullName} (${input.paymentMethod})`,
      },
      tx
    );

    return payment;
  });
}

export async function reversePayment(
  organizationId: string,
  paymentId: string,
  userId: string,
  reason: string
) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: { id: paymentId, organizationId },
      include: {
        allocations: {
          where: { isReversed: false },
          include: { invoice: true },
        },
        tenancy: true,
        tenant: { select: { fullName: true } },
      },
    });

    if (!payment) throw new ServiceError("Payment not found", 404);
    if (payment.status === PaymentStatus.REVERSED) {
      throw new ServiceError("Payment is already reversed", 400);
    }

    for (const alloc of payment.allocations) {
      const inv = alloc.invoice;
      const newPaid = subMoney(inv.paidAmount, alloc.amount);
      const safePaid = compareMoney(newPaid, 0) < 0 ? new Prisma.Decimal(0) : newPaid;
      const effectiveTotal = subMoney(inv.totalAmount, inv.waivedAmount);
      const newOutstanding = subMoney(effectiveTotal, safePaid);
      const newStatus = deriveInvoiceStatus({
        totalAmount: inv.totalAmount,
        paidAmount: safePaid,
        waivedAmount: inv.waivedAmount,
        dueDate: inv.dueDate,
      });

      await tx.rentInvoice.update({
        where: { id: inv.id },
        data: {
          paidAmount: safePaid,
          outstandingAmount: newOutstanding,
          status: newStatus,
        },
      });

      await tx.paymentAllocation.update({
        where: { id: alloc.id },
        data: { isReversed: true, reversedAt: new Date() },
      });
    }

    if (compareMoney(payment.advanceAmount, 0) > 0) {
      const remainingAdvance = subMoney(
        payment.tenancy.advanceCreditBalance,
        payment.advanceAmount
      );
      await tx.tenancy.update({
        where: { id: payment.tenancyId },
        data: {
          advanceCreditBalance:
            compareMoney(remainingAdvance, 0) < 0
              ? new Prisma.Decimal(0)
              : remainingAdvance,
        },
      });
    }

    const reversed = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.REVERSED,
        reversedAt: new Date(),
        reversedByUserId: userId,
        reversalReason: reason,
      },
    });

    await recordAuditLog(
      {
        organizationId,
        userId,
        action: "PAYMENT_REVERSED",
        entityType: "Payment",
        entityId: payment.id,
        summary: `Reversed payment ${payment.receiptNumber} (₹${payment.amountReceived.toFixed(2)}): ${reason}`,
      },
      tx
    );

    return reversed;
  });
}

export async function listPayments(
  organizationId: string,
  filters?: { propertyId?: string; tenantId?: string; status?: string }
) {
  return prisma.payment.findMany({
    where: {
      organizationId,
      ...(filters?.propertyId && filters.propertyId !== "ALL"
        ? { propertyId: filters.propertyId }
        : {}),
      ...(filters?.tenantId ? { tenantId: filters.tenantId } : {}),
      ...(filters?.status && filters.status !== "ALL"
        ? { status: filters.status as PaymentStatus }
        : {}),
    },
    include: {
      tenant: { select: { id: true, fullName: true, mobileNumber: true } },
      property: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
      allocations: {
        include: {
          invoice: { select: { id: true, invoiceNumber: true, billingPeriodKey: true } },
        },
      },
    },
    orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function getPaymentDetail(
  organizationId: string,
  paymentId: string
) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, organizationId },
    include: {
      organization: true,
      tenant: true,
      property: true,
      unit: true,
      tenancy: true,
      allocations: {
        include: {
          invoice: true,
        },
      },
    },
  });
  if (!payment) throw new ServiceError("Payment not found", 404);

  const openInvoices = await prisma.rentInvoice.findMany({
    where: {
      organizationId,
      tenancyId: payment.tenancyId,
      status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
    },
    select: { outstandingAmount: true },
  });
  const remainingOutstanding = sumMoney(
    openInvoices.map((i) => i.outstandingAmount)
  );

  return { payment, remainingOutstanding };
}

export async function generatePaymentReceiptPdf(
  organizationId: string,
  paymentId: string
): Promise<{ buffer: Buffer; filename: string }> {
  const { payment, remainingOutstanding } = await getPaymentDetail(
    organizationId,
    paymentId
  );

  const doc = new PDFDocument({ size: "A4", margin: 48 });
  const chunks: Buffer[] = [];

  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  // Header
  doc
    .fontSize(20)
    .fillColor("#176B52")
    .text("RENTDE", 48, 48)
    .fontSize(9)
    .fillColor("#737373")
    .text("RENT PAYMENT RECEIPT", 48, 72);

  doc
    .fontSize(11)
    .fillColor("#171717")
    .text(payment.organization.name, 300, 48, { align: "right" })
    .fontSize(9)
    .fillColor("#737373")
    .text(
      payment.organization.businessAddress ||
        `${payment.organization.country} · ${payment.organization.currency}`,
      300,
      64,
      { align: "right" }
    );

  doc
    .moveTo(48, 96)
    .lineTo(547, 96)
    .strokeColor("#EAEAEA")
    .stroke();

  // Receipt Meta
  doc
    .fontSize(10)
    .fillColor("#737373")
    .text("Receipt Number", 48, 114)
    .fillColor("#171717")
    .fontSize(11)
    .text(payment.receiptNumber, 48, 128);

  doc
    .fontSize(10)
    .fillColor("#737373")
    .text("Payment Date", 220, 114)
    .fillColor("#171717")
    .fontSize(11)
    .text(formatDateIN(payment.paymentDate), 220, 128);

  doc
    .fontSize(10)
    .fillColor("#737373")
    .text("Status", 400, 114)
    .fillColor(payment.status === "REVERSED" ? "#B83A3A" : "#176B52")
    .fontSize(11)
    .text(payment.status, 400, 128);

  // Tenant & Property Box
  doc
    .roundedRect(48, 160, 499, 86, 6)
    .fillAndStroke("#F7F8F7", "#EAEAEA");

  doc
    .fillColor("#737373")
    .fontSize(9)
    .text("RECEIVED FROM", 64, 174)
    .fillColor("#171717")
    .fontSize(11)
    .text(payment.tenant.fullName, 64, 188)
    .fontSize(9)
    .fillColor("#737373")
    .text(`Mobile: ${payment.tenant.mobileNumber}`, 64, 204);

  doc
    .fillColor("#737373")
    .fontSize(9)
    .text("PROPERTY & UNIT", 300, 174)
    .fillColor("#171717")
    .fontSize(11)
    .text(`${payment.property.name} — Unit ${payment.unit.unitNumber}`, 300, 188)
    .fontSize(9)
    .fillColor("#737373")
    .text(
      `${payment.property.city}, ${payment.property.state}`,
      300,
      204
    );

  // Payment Summary
  let y = 272;
  doc
    .fillColor("#171717")
    .fontSize(11)
    .text("Payment Breakdown", 48, y);

  y += 20;
  const rows: Array<[string, string]> = [
    ["Amount Received", formatINR(payment.amountReceived, { showDecimals: true })],
    ["Payment Method", payment.paymentMethod.replaceAll("_", " ")],
    ["Transaction Reference", payment.transactionReference || "—"],
    [
      "Billing Periods Covered",
      payment.allocations.length > 0
        ? payment.allocations
            .map((a) => `${a.invoice.billingPeriodKey} (${formatINR(a.amount)})`)
            .join(", ")
        : "Advance Credit",
    ],
    [
      "Advance Credit Added",
      formatINR(payment.advanceAmount, { showDecimals: true }),
    ],
    [
      "Remaining Outstanding Balance",
      formatINR(remainingOutstanding, { showDecimals: true }),
    ],
  ];

  for (const [label, value] of rows) {
    doc
      .fontSize(10)
      .fillColor("#737373")
      .text(label, 48, y, { width: 220 })
      .fillColor("#171717")
      .text(value, 270, y, { width: 277, align: "right" });
    y += 22;
    doc.moveTo(48, y - 6).lineTo(547, y - 6).strokeColor("#EAEAEA").stroke();
  }

  if (payment.notes) {
    y += 12;
    doc.fontSize(9).fillColor("#737373").text(`Notes: ${payment.notes}`, 48, y);
  }

  doc
    .fontSize(8)
    .fillColor("#737373")
    .text(
      "Generated by RENTDE · Every property. Every tenant. Every payment. One workspace.",
      48,
      760,
      { align: "center", width: 499 }
    );

  doc.end();

  const buffer = await new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  return {
    buffer,
    filename: `${payment.receiptNumber}.pdf`,
  };
}
