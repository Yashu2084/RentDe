import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import {
  exportReportCsv,
  exportReportExcel,
  exportReportPdf,
  generateReport,
  type ReportType,
} from "@/services/report.service";
import { handleApiError } from "@/lib/utils/api-response";

const VALID_REPORT_TYPES = new Set<ReportType>([
  "monthly_rental_income",
  "annual_rental_income",
  "property_wise_income",
  "tenant_payment_history",
  "outstanding_rent",
  "overdue_rent",
  "occupancy",
  "vacant_units",
  "security_deposits",
  "rent_revisions",
  "tenant_movements",
  "property_expenses",
]);

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("reports:read");
    const sp = req.nextUrl.searchParams;
    const rawType = (sp.get("type") || "monthly_rental_income") as ReportType;
    if (!VALID_REPORT_TYPES.has(rawType)) {
      return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
    }

    const report = await generateReport(ctx.organization.id, {
      type: rawType,
      dateFrom: sp.get("dateFrom") ?? undefined,
      dateTo: sp.get("dateTo") ?? undefined,
      propertyId: sp.get("propertyId") ?? undefined,
      tenantId: sp.get("tenantId") ?? undefined,
      status: sp.get("status") ?? undefined,
    });

    const format = sp.get("format") || "json";
    if (format === "csv") {
      const csv = exportReportCsv(report);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="rentde-${rawType}.csv"`,
        },
      });
    }

    if (format === "xlsx") {
      const buf = await exportReportExcel(report);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="rentde-${rawType}.xlsx"`,
        },
      });
    }

    if (format === "pdf") {
      const buf = await exportReportPdf(report);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="rentde-${rawType}.pdf"`,
        },
      });
    }

    return NextResponse.json({ report });
  } catch (error) {
    return handleApiError(error);
  }
}
