import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { reversePaymentSchema } from "@/lib/validations/rent";
import {
  getPaymentDetail,
  reversePayment,
} from "@/services/payment.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("payments:read");
    const { id } = await params;
    const detail = await getPaymentDetail(ctx.organization.id, id);
    return NextResponse.json(detail);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("payments:reverse");
    const { id } = await params;
    const body = await req.json();
    const parsed = reversePaymentSchema.parse(body);
    const payment = await reversePayment(
      ctx.organization.id,
      id,
      ctx.user.id,
      parsed.reason
    );
    return NextResponse.json({ payment });
  } catch (error) {
    return handleApiError(error);
  }
}
