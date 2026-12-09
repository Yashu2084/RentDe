import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import {
  createExpense,
  getExpensesAndNoiSummary,
} from "@/services/operations.service";
import { handleApiError } from "@/lib/utils/api-response";
import { ExpenseCategory } from "@prisma/client";

const createExpenseSchema = z.object({
  propertyId: z.string().uuid("Select a valid property"),
  category: z.nativeEnum(ExpenseCategory),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  expenseDate: z.string().min(1, "Expense date is required"),
  vendorName: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().min(2, "Description is required").max(1000),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("expenses:read");
    const propertyId = req.nextUrl.searchParams.get("propertyId") ?? undefined;
    const summary = await getExpensesAndNoiSummary(
      ctx.organization.id,
      propertyId
    );
    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("expenses:write");
    const body = await req.json();
    const parsed = createExpenseSchema.parse(body);
    const expense = await createExpense(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
