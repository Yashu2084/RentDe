import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { generateRentInvoicesSchema } from "@/lib/validations/rent";
import {
  generateMonthlyInvoices,
  listInvoices,
} from "@/services/rent.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("rent:read");
    const sp = req.nextUrl.searchParams;
    const invoices = await listInvoices(ctx.organization.id, {
      status: sp.get("status") ?? undefined,
      propertyId: sp.get("propertyId") ?? undefined,
      tenantId: sp.get("tenantId") ?? undefined,
      periodKey: sp.get("periodKey") ?? undefined,
    });
    return NextResponse.json({ invoices });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("rent:write");
    const body = await req.json();
    const parsed = generateRentInvoicesSchema.parse(body);
    const result = await generateMonthlyInvoices({
      organizationId: ctx.organization.id,
      userId: ctx.user.id,
      year: parsed.year,
      month: parsed.month,
      tenancyId: parsed.tenancyId,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
