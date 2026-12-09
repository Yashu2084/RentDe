import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { recordPaymentSchema } from "@/lib/validations/rent";
import { listPayments, recordPayment } from "@/services/payment.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("payments:read");
    const sp = req.nextUrl.searchParams;
    const payments = await listPayments(ctx.organization.id, {
      propertyId: sp.get("propertyId") ?? undefined,
      tenantId: sp.get("tenantId") ?? undefined,
      status: sp.get("status") ?? undefined,
    });
    return NextResponse.json({ payments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("payments:write");
    const body = await req.json();
    const parsed = recordPaymentSchema.parse(body);
    const payment = await recordPayment(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ payment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
