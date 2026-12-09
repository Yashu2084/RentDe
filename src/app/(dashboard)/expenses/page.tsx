import React from "react";
import { requirePageAuth } from "@/lib/auth";
import { getExpensesAndNoiSummary } from "@/services/operations.service";
import { formatINR } from "@/lib/utils/money";
import { PageHeader } from "@/components/ui/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { ExpensesClient } from "@/components/operations/expenses-client";

export default async function ExpensesPage() {
  const ctx = await requirePageAuth();
  const { expenses, properties, totals } = await getExpensesAndNoiSummary(
    ctx.organization.id
  );

  const serialized = expenses.map((e) => ({
    id: e.id,
    propertyName: e.property.name,
    category: e.category,
    amount: e.amount.toString(),
    expenseDate: e.expenseDate.toISOString(),
    vendorName: e.vendorName,
    description: e.description,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Property Expenses & Net Operating Income"
        description="Rental income and property expenses are tracked separately with real-time NOI calculation."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Total Rental Income
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#176B52]">
              {formatINR(totals.totalIncome)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Total Property Expenses
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#B83A3A]">
              {formatINR(totals.totalExpenses)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Net Operating Income (NOI)
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {formatINR(totals.netOperatingIncome)}
            </p>
          </CardContent>
        </Card>
      </div>

      <ExpensesClient properties={properties} expenses={serialized} />
    </div>
  );
}
