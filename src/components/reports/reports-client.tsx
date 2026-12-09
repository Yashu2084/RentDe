"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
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

const REPORT_TYPES = [
  { value: "monthly_rental_income", label: "1. Monthly Rental Income" },
  { value: "annual_rental_income", label: "2. Annual Rental Income" },
  { value: "property_wise_income", label: "3. Property-wise Income & NOI" },
  { value: "tenant_payment_history", label: "4. Tenant-wise Payment History" },
  { value: "outstanding_rent", label: "5. Outstanding Rent" },
  { value: "overdue_rent", label: "6. Overdue Rent" },
  { value: "occupancy", label: "7. Occupancy" },
  { value: "vacant_units", label: "8. Vacant Units" },
  { value: "security_deposits", label: "9. Security Deposits" },
  { value: "rent_revisions", label: "10. Rent Revisions" },
  { value: "tenant_movements", label: "11. Tenant Movements" },
  { value: "property_expenses", label: "12. Property Expenses" },
];

interface ReportState {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  summary: Record<string, string | number>;
}

export function ReportsClient({
  properties,
}: {
  properties: Array<{ id: string; name: string }>;
}) {
  const [type, setType] = useState("monthly_rental_income");
  const [propertyId, setPropertyId] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [report, setReport] = useState<ReportState | null>(null);
  const [loading, setLoading] = useState(false);

  const queryParams = new URLSearchParams({
    type,
    ...(propertyId !== "ALL" ? { propertyId } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  }).toString();

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/reports?${queryParams}`)
      .then((r) => r.json())
      .then((d) => {
        if (active && d.report) setReport(d.report);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryParams]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Report Builder & Export</CardTitle>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/reports?${queryParams}&format=pdf`}
              className="inline-flex items-center gap-1 rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-[#F7F8F7]"
            >
              <Download className="h-3.5 w-3.5" />
              PDF
            </a>
            <a
              href={`/api/reports?${queryParams}&format=xlsx`}
              className="inline-flex items-center gap-1 rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-[#F7F8F7]"
            >
              <Download className="h-3.5 w-3.5" />
              Excel (.xlsx)
            </a>
            <a
              href={`/api/reports?${queryParams}&format=csv`}
              className="inline-flex items-center gap-1 rounded-md bg-[#176B52] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#125742]"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </a>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div>
            <Label>Report Type</Label>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {REPORT_TYPES.map((rt) => (
                <option key={rt.value} value={rt.value}>
                  {rt.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Property</Label>
            <Select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
            >
              <option value="ALL">All Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>From Date</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div>
            <Label>To Date</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="rounded-lg border border-[#EAEAEA] bg-white p-8 text-center text-sm text-[#737373]">
          Computing financial report...
        </div>
      ) : report ? (
        <Card>
          <CardHeader>
            <CardTitle>{report.title}</CardTitle>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-[#176B52]">
              {Object.entries(report.summary).map(([k, v]) => (
                <span key={k}>
                  {k}: {v}
                </span>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {report.rows.length === 0 ? (
              <p className="p-6 text-sm text-[#737373]">
                No matching records for the selected filters.
              </p>
            ) : (
              <TableWrapper className="border-0 rounded-none">
                <Table>
                  <TableHead>
                    <TableRow>
                      {report.columns.map((col) => (
                        <TableTh key={col}>{col}</TableTh>
                      ))}
                    </TableRow>
                  </TableHead>
                  <tbody>
                    {report.rows.map((row, rIdx) => (
                      <TableRow key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <TableTd key={cIdx} className="tabular-nums">
                            {cell}
                          </TableTd>
                        ))}
                      </TableRow>
                    ))}
                  </tbody>
                </Table>
              </TableWrapper>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
