import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { invoiceAdjustmentSchema } from "@/lib/validations/rent";
import {
  adjustOrWaiveInvoice,
  getInvoiceDetail,
} from "@/services/rent.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("rent:read");
    const { id } = await params;
    const invoice = await getInvoiceDetail(ctx.organization.id, id);
    return NextResponse.json({ invoice });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("rent:write");
    const { id } = await params;
    const body = await req.json();
    const parsed = invoiceAdjustmentSchema.parse(body);
    const invoice = await adjustOrWaiveInvoice(
      ctx.organization.id,
      id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ invoice });
  } catch (error) {
    return handleApiError(error);
  }
}
