"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";
import { formatDateIN } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/money";

export function ExpensesClient({
  properties,
  expenses,
}: {
  properties: Array<{ id: string; name: string }>;
  expenses: Array<{
    id: string;
    propertyName: string;
    category: string;
    amount: string;
    expenseDate: string;
    vendorName: string | null;
    description: string;
  }>;
}) {
  const router = useRouter();
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? "");
  const [category, setCategory] = useState("MAINTENANCE");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [vendorName, setVendorName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId,
          category,
          amount: Number(amount),
          expenseDate,
          vendorName: vendorName || null,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to record expense");
        return;
      }
      setAmount("");
      setVendorName("");
      setDescription("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Record Property Expense</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="mb-3 rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2 text-xs text-[#B83A3A]">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>Property *</Label>
              <Select
                required
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
              >
                <option value="">Select property...</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="MAINTENANCE">Maintenance</option>
                <option value="REPAIR">Repair</option>
                <option value="UTILITY">Utility</option>
                <option value="TAX">Property Tax</option>
                <option value="INSURANCE">Insurance</option>
                <option value="CLEANING">Cleaning</option>
                <option value="SECURITY">Security</option>
                <option value="MANAGEMENT_FEE">Management Fee</option>
                <option value="OTHER">Other</option>
              </Select>
            </div>
            <div>
              <Label>Amount (₹) *</Label>
              <Input
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="3500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>Expense Date *</Label>
              <Input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Vendor Name</Label>
              <Input
                placeholder="BBMP / Bescom / Local Contractor"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
              />
            </div>
            <div>
              <Label>Description *</Label>
              <Input
                required
                placeholder="Water pump servicing"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" disabled={loading || !propertyId}>
                <Plus className="h-4 w-4" />
                {loading ? "Saving..." : "Record Expense"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {expenses.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#EAEAEA] bg-white p-8 text-center text-sm text-[#737373]">
          No property expenses recorded yet.
        </div>
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Date</TableTh>
                <TableTh>Property</TableTh>
                <TableTh>Category</TableTh>
                <TableTh>Vendor</TableTh>
                <TableTh>Description</TableTh>
                <TableTh className="text-right">Amount</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {expenses.map((e) => (
                <TableRow key={e.id}>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(e.expenseDate)}
                  </TableTd>
                  <TableTd className="font-medium">{e.propertyName}</TableTd>
                  <TableTd>{e.category.replaceAll("_", " ")}</TableTd>
                  <TableTd className="text-[#737373]">
                    {e.vendorName || "—"}
                  </TableTd>
                  <TableTd>{e.description}</TableTd>
                  <TableTd className="text-right font-semibold tabular-nums text-[#B83A3A]">
                    {formatINR(e.amount)}
                  </TableTd>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </TableWrapper>
      )}
    </div>
  );
}
