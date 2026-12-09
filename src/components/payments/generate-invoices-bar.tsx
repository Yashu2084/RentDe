"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function GenerateInvoicesBar({
  defaultYear,
  defaultMonth,
}: {
  defaultYear: number;
  defaultMonth: number;
}) {
  const router = useRouter();
  const [year, setYear] = useState(defaultYear);
  const [month, setMonth] = useState(defaultMonth);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/rent/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, month }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate invoices");
        return;
      }
      setMessage(
        `Generated ${data.createdCount} invoice(s); skipped ${data.skippedCount} already billed.`
      );
      router.refresh();
    } catch {
      setError("Network error while generating invoices.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#EAEAEA] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#737373]">
          Generate Monthly Invoices:
        </span>
        <select
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          className="h-8 rounded-md border border-[#EAEAEA] bg-white px-2.5 text-xs"
        >
          {Array.from({ length: 12 }, (_, idx) => (
            <option key={idx + 1} value={idx + 1}>
              {new Date(2026, idx, 1).toLocaleString("en-IN", { month: "long" })}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="h-8 w-20 rounded-md border border-[#EAEAEA] bg-white px-2.5 text-xs"
        />
        <Button size="sm" onClick={handleGenerate} disabled={loading}>
          <RefreshCw className="h-3.5 w-3.5" />
          {loading ? "Generating..." : "Generate Invoices"}
        </Button>
      </div>
      {message ? (
        <span className="text-xs font-medium text-[#1F7A4D]">{message}</span>
      ) : error ? (
        <span className="text-xs font-medium text-[#B83A3A]">{error}</span>
      ) : null}
    </div>
  );
}
