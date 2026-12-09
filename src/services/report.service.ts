import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prisma";
import { decimalToNumber, formatINR, sumMoney } from "@/lib/utils/money";
import { formatDateIN, toIST } from "@/lib/utils/date";
import { InvoiceStatus } from "@prisma/client";

export type ReportType =
  | "monthly_rental_income"
  | "annual_rental_income"
  | "property_wise_income"
  | "tenant_payment_history"
  | "outstanding_rent"
  | "overdue_rent"
  | "occupancy"
  | "vacant_units"
  | "security_deposits"
  | "rent_revisions"
  | "tenant_movements"
  | "property_expenses";

export interface ReportFilter {
  type: ReportType;
  dateFrom?: string;
  dateTo?: string;
  propertyId?: string;
  tenantId?: string;
  status?: string;
}

export interface ReportResult {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  summary: Record<string, string | number>;
}

export async function generateReport(
  organizationId: string,
  filter: ReportFilter
): Promise<ReportResult> {
  const dateFilter =
    filter.dateFrom || filter.dateTo
      ? {
          ...(filter.dateFrom ? { gte: new Date(filter.dateFrom) } : {}),
          ...(filter.dateTo
            ? { lte: new Date(`${filter.dateTo}T23:59:59.999Z`) }
            : {}),
        }
      : undefined;

  const propFilter =
    filter.propertyId && filter.propertyId !== "ALL"
      ? filter.propertyId
      : undefined;

  switch (filter.type) {
    case "monthly_rental_income": {
      const payments = await prisma.payment.findMany({
        where: {
          organizationId,
          status: "COMPLETED",
          ...(propFilter ? { propertyId: propFilter } : {}),
          ...(filter.tenantId ? { tenantId: filter.tenantId } : {}),
          ...(dateFilter ? { paymentDate: dateFilter } : {}),
        },
        select: { paymentDate: true, amountReceived: true },
        orderBy: { paymentDate: "asc" },
      });

      const grouped = new Map<string, number>();
      for (const p of payments) {
        const d = toIST(p.paymentDate);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        grouped.set(key, (grouped.get(key) ?? 0) + decimalToNumber(p.amountReceived));
      }

      const rows = Array.from(grouped.entries()).map(([month, total]) => [
        month,
        formatINR(total),
      ]);
      const grandTotal = sumMoney(payments.map((p) => p.amountReceived));
      return {
        title: "Monthly Rental Income Report",
        columns: ["Billing Month", "Collected Income (INR)"],
        rows,
        summary: { "Total Collected": formatINR(grandTotal) },
      };
    }

    case "annual_rental_income": {
      const payments = await prisma.payment.findMany({
        where: {
          organizationId,
          status: "COMPLETED",
          ...(propFilter ? { propertyId: propFilter } : {}),
          ...(dateFilter ? { paymentDate: dateFilter } : {}),
        },
        select: { paymentDate: true, amountReceived: true },
      });

      const grouped = new Map<number, number>();
      for (const p of payments) {
        const yr = toIST(p.paymentDate).getFullYear();
        grouped.set(yr, (grouped.get(yr) ?? 0) + decimalToNumber(p.amountReceived));
      }
      const rows = Array.from(grouped.entries())
        .sort((a, b) => b[0] - a[0])
        .map(([year, total]) => [year, formatINR(total)]);
      return {
        title: "Annual Rental Income Report",
        columns: ["Year", "Total Income (INR)"],
        rows,
        summary: {
          "Total Collected": formatINR(
            sumMoney(payments.map((p) => p.amountReceived))
          ),
        },
      };
    }

    case "property_wise_income": {
      const properties = await prisma.property.findMany({
        where: {
          organizationId,
          ...(propFilter ? { id: propFilter } : {}),
        },
        include: {
          payments: {
            where: {
              status: "COMPLETED",
              ...(dateFilter ? { paymentDate: dateFilter } : {}),
            },
            select: { amountReceived: true },
          },
          expenses: {
            where: dateFilter ? { expenseDate: dateFilter } : undefined,
            select: { amount: true },
          },
        },
      });

      const rows = properties.map((p) => {
        const income = sumMoney(p.payments.map((x) => x.amountReceived));
        const expense = sumMoney(p.expenses.map((x) => x.amount));
        const noi = decimalToNumber(income) - decimalToNumber(expense);
        return [p.name, p.city, formatINR(income), formatINR(expense), formatINR(noi)];
      });
      return {
        title: "Property-wise Rental Income & NOI Report",
        columns: ["Property", "City", "Rental Income", "Expenses", "Net Operating Income"],
        rows,
        summary: { Properties: properties.length },
      };
    }

    case "tenant_payment_history": {
      const payments = await prisma.payment.findMany({
        where: {
          organizationId,
          ...(propFilter ? { propertyId: propFilter } : {}),
          ...(filter.tenantId ? { tenantId: filter.tenantId } : {}),
          ...(dateFilter ? { paymentDate: dateFilter } : {}),
        },
        include: {
          tenant: { select: { fullName: true } },
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
        orderBy: { paymentDate: "desc" },
      });

      return {
        title: "Tenant Payment History Report",
        columns: [
          "Receipt #",
          "Date",
          "Tenant",
          "Property · Unit",
          "Method",
          "Status",
          "Amount",
        ],
        rows: payments.map((p) => [
          p.receiptNumber,
          formatDateIN(p.paymentDate),
          p.tenant.fullName,
          `${p.property.name} · ${p.unit.unitNumber}`,
          p.paymentMethod,
          p.status,
          formatINR(p.amountReceived),
        ]),
        summary: {
          "Total Completed": formatINR(
            sumMoney(
              payments
                .filter((p) => p.status === "COMPLETED")
                .map((p) => p.amountReceived)
            )
          ),
        },
      };
    }

    case "outstanding_rent":
    case "overdue_rent": {
      const isOverdueOnly = filter.type === "overdue_rent";
      const invoices = await prisma.rentInvoice.findMany({
        where: {
          organizationId,
          ...(propFilter ? { propertyId: propFilter } : {}),
          ...(filter.tenantId ? { tenantId: filter.tenantId } : {}),
          status: isOverdueOnly
            ? InvoiceStatus.OVERDUE
            : { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
          outstandingAmount: { gt: 0 },
        },
        include: {
          tenant: { select: { fullName: true, mobileNumber: true } },
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
        orderBy: { dueDate: "asc" },
      });

      const totalOut = sumMoney(invoices.map((i) => i.outstandingAmount));
      return {
        title: isOverdueOnly ? "Overdue Rent Report" : "Outstanding Rent Report",
        columns: [
          "Invoice #",
          "Period",
          "Tenant",
          "Mobile",
          "Property · Unit",
          "Due Date",
          "Status",
          "Outstanding",
        ],
        rows: invoices.map((i) => [
          i.invoiceNumber,
          i.billingPeriodKey,
          i.tenant.fullName,
          i.tenant.mobileNumber,
          `${i.property.name} · ${i.unit.unitNumber}`,
          formatDateIN(i.dueDate),
          i.status,
          formatINR(i.outstandingAmount),
        ]),
        summary: { "Total Outstanding": formatINR(totalOut) },
      };
    }

    case "occupancy": {
      const properties = await prisma.property.findMany({
        where: { organizationId, ...(propFilter ? { id: propFilter } : {}) },
        include: { units: { select: { status: true } } },
      });
      return {
        title: "Property Occupancy Report",
        columns: [
          "Property",
          "Total Units",
          "Occupied",
          "Vacant",
          "Maintenance",
          "Occupancy %",
        ],
        rows: properties.map((p) => {
          const total = p.units.length;
          const occ = p.units.filter((u) => u.status === "OCCUPIED").length;
          const vac = p.units.filter((u) => u.status === "VACANT").length;
          const maint = p.units.filter((u) => u.status === "MAINTENANCE").length;
          const pct = total > 0 ? Math.round((occ / total) * 100) : 0;
          return [p.name, total, occ, vac, maint, `${pct}%`];
        }),
        summary: { Properties: properties.length },
      };
    }

    case "vacant_units": {
      const units = await prisma.unit.findMany({
        where: {
          organizationId,
          status: "VACANT",
          ...(propFilter ? { propertyId: propFilter } : {}),
        },
        include: { property: { select: { name: true, city: true } } },
      });
      return {
        title: "Vacant Units Report",
        columns: ["Property", "City", "Unit", "Floor", "Type", "Default Rent"],
        rows: units.map((u) => [
          u.property.name,
          u.property.city,
          u.unitNumber,
          u.floor,
          u.unitType,
          formatINR(u.defaultRent),
        ]),
        summary: { "Vacant Units": units.length },
      };
    }

    case "security_deposits": {
      const deposits = await prisma.securityDeposit.findMany({
        where: { organizationId },
        include: {
          tenancy: {
            include: {
              tenant: { select: { fullName: true } },
              property: { select: { name: true } },
              unit: { select: { unitNumber: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      const heldTotal = sumMoney(deposits.map((d) => d.heldAmount));
      return {
        title: "Security Deposits Ledger Report",
        columns: [
          "Tenant",
          "Property · Unit",
          "Held",
          "Deducted",
          "Refunded",
          "Status",
        ],
        rows: deposits.map((d) => [
          d.tenancy.tenant.fullName,
          `${d.tenancy.property.name} · ${d.tenancy.unit.unitNumber}`,
          formatINR(d.heldAmount),
          formatINR(d.deductedAmount),
          formatINR(d.refundedAmount),
          d.status,
        ]),
        summary: { "Total Held": formatINR(heldTotal) },
      };
    }

    case "rent_revisions": {
      const revisions = await prisma.rentRevision.findMany({
        where: { organizationId },
        include: {
          tenancy: {
            include: {
              tenant: { select: { fullName: true } },
              property: { select: { name: true } },
              unit: { select: { unitNumber: true } },
            },
          },
        },
        orderBy: { effectiveDate: "desc" },
      });
      return {
        title: "Rent Revisions History Report",
        columns: [
          "Tenant",
          "Property · Unit",
          "Type",
          "Previous",
          "Revised",
          "Effective Date",
          "Status",
        ],
        rows: revisions.map((r) => [
          r.tenancy.tenant.fullName,
          `${r.tenancy.property.name} · ${r.tenancy.unit.unitNumber}`,
          r.revisionType,
          formatINR(r.previousRent),
          formatINR(r.revisedRent),
          formatDateIN(r.effectiveDate),
          r.status,
        ]),
        summary: { "Total Revisions": revisions.length },
      };
    }

    case "tenant_movements": {
      const tenancies = await prisma.tenancy.findMany({
        where: {
          organizationId,
          ...(propFilter ? { propertyId: propFilter } : {}),
        },
        include: {
          tenant: { select: { fullName: true } },
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
        orderBy: { moveInDate: "desc" },
      });
      return {
        title: "Tenant Movements (Move-In / Notice / Move-Out) Report",
        columns: [
          "Tenant",
          "Property · Unit",
          "Status",
          "Move-In",
          "Notice Date",
          "Expected Move-Out",
          "Actual Move-Out",
        ],
        rows: tenancies.map((t) => [
          t.tenant.fullName,
          `${t.property.name} · ${t.unit.unitNumber}`,
          t.status,
          formatDateIN(t.moveInDate),
          formatDateIN(t.noticeGivenDate),
          formatDateIN(t.expectedMoveOutDate),
          formatDateIN(t.actualMoveOutDate),
        ]),
        summary: { "Total Tenancies": tenancies.length },
      };
    }

    case "property_expenses": {
      const expenses = await prisma.expense.findMany({
        where: {
          organizationId,
          ...(propFilter ? { propertyId: propFilter } : {}),
          ...(dateFilter ? { expenseDate: dateFilter } : {}),
        },
        include: { property: { select: { name: true } } },
        orderBy: { expenseDate: "desc" },
      });
      const totalExp = sumMoney(expenses.map((e) => e.amount));
      return {
        title: "Property Expenses Report",
        columns: ["Date", "Property", "Category", "Vendor", "Description", "Amount"],
        rows: expenses.map((e) => [
          formatDateIN(e.expenseDate),
          e.property.name,
          e.category,
          e.vendorName || "—",
          e.description,
          formatINR(e.amount),
        ]),
        summary: { "Total Expenses": formatINR(totalExp) },
      };
    }
  }
}

export function exportReportCsv(report: ReportResult): string {
  const escape = (val: string | number) => {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replaceAll('"', '""')}"`;
    }
    return s;
  };
  const lines = [
    report.columns.map(escape).join(","),
    ...report.rows.map((r) => r.map(escape).join(",")),
  ];
  return lines.join("\r\n");
}

export async function exportReportExcel(report: ReportResult): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Report");
  ws.addRow([report.title]);
  ws.addRow([]);
  const header = ws.addRow(report.columns);
  header.font = { bold: true };
  for (const row of report.rows) {
    ws.addRow(row);
  }
  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function exportReportPdf(report: ReportResult): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 40 });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));

  doc.fontSize(16).fillColor("#176B52").text("RENTDE", 40, 40);
  doc.fontSize(13).fillColor("#171717").text(report.title, 40, 62);
  doc
    .fontSize(9)
    .fillColor("#737373")
    .text(`Generated: ${formatDateIN(new Date())}`, 40, 82);

  let y = 108;
  const summaryText = Object.entries(report.summary)
    .map(([k, v]) => `${k}: ${v}`)
    .join("   |   ");
  if (summaryText) {
    doc.fontSize(10).fillColor("#171717").text(summaryText, 40, y);
    y += 22;
  }

  doc.fontSize(9).fillColor("#176B52").text(report.columns.join("  |  "), 40, y);
  y += 16;
  doc.moveTo(40, y - 4).lineTo(555, y - 4).strokeColor("#EAEAEA").stroke();

  for (const row of report.rows) {
    if (y > 760) {
      doc.addPage();
      y = 48;
    }
    doc.fontSize(8.5).fillColor("#171717").text(row.join("  |  "), 40, y, {
      width: 515,
    });
    y += 18;
  }

  doc.end();
  return new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}
