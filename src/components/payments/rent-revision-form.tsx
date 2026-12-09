"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { formatINR } from "@/lib/utils/money";

interface TenancyChoice {
  id: string;
  tenantName: string;
  propertyName: string;
  unitNumber: string;
  monthlyRent: number;
}

export function RentRevisionForm({
  tenancies,
  defaultTenancyId,
}: {
  tenancies: TenancyChoice[];
  defaultTenancyId?: string;
}) {
  const router = useRouter();
  const [tenancyId, setTenancyId] = useState(
    defaultTenancyId || tenancies[0]?.id || ""
  );
  const [revisionType, setRevisionType] = useState<"INCREASE" | "DECREASE">(
    "INCREASE"
  );
  const [changeMode, setChangeMode] = useState<"FIXED" | "PERCENTAGE">("FIXED");
  const [changeValue, setChangeValue] = useState("1500");
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [prorationPolicy, setProrationPolicy] = useState<
    "NEXT_FULL_CYCLE" | "PRORATE_MID_CYCLE"
  >("NEXT_FULL_CYCLE");
  const [reason, setReason] = useState("Annual rent escalation");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<string | null>(null);

  const selected = tenancies.find((t) => t.id === tenancyId);

  const calculatedRevised = useMemo(() => {
    if (!selected) return 0;
    const val = Number(changeValue || 0);
    const delta =
      changeMode === "PERCENTAGE"
        ? (selected.monthlyRent * val) / 100
        : val;
    return revisionType === "INCREASE"
      ? selected.monthlyRent + delta
      : Math.max(0, selected.monthlyRent - delta);
  }, [selected, changeMode, changeValue, revisionType]);

  const liveNotificationPreview = selected
    ? `Hello ${selected.tenantName}, please note that the monthly rent for ${selected.propertyName}, Unit ${selected.unitNumber}, will be revised from ${formatINR(selected.monthlyRent)} to ${formatINR(calculatedRevised)} effective ${effectiveDate}.${reason ? ` Reason: ${reason}.` : ""}`
    : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPreviewResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/rent-revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenancyId,
          revisionType,
          changeMode,
          changeValue: Number(changeValue),
          effectiveDate,
          prorationPolicy,
          reason: reason || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save rent revision");
        return;
      }
      setPreviewResult(data.previewMessage);
      router.refresh();
    } catch {
      setError("Network error while saving rent revision.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule or Apply Rent Revision</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="mb-4 rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2 text-xs text-[#B83A3A]">
            {error}
          </div>
        ) : null}
        {previewResult ? (
          <div className="mb-4 rounded-md border border-[#C9E6D5] bg-[#E9F5EE] px-3 py-2 text-xs text-[#1F7A4D]">
            Revision saved. Tenant preview: {previewResult}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Tenancy *</Label>
              <Select
                required
                value={tenancyId}
                onChange={(e) => setTenancyId(e.target.value)}
              >
                <option value="">Select tenancy...</option>
                {tenancies.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tenantName} — {t.propertyName} Unit {t.unitNumber} (
                    {formatINR(t.monthlyRent)})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Effective Date *</Label>
              <Input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <Label>Direction</Label>
              <Select
                value={revisionType}
                onChange={(e) =>
                  setRevisionType(e.target.value as "INCREASE" | "DECREASE")
                }
              >
                <option value="INCREASE">Rent Increase</option>
                <option value="DECREASE">Rent Decrease</option>
              </Select>
            </div>
            <div>
              <Label>Calculation Mode</Label>
              <Select
                value={changeMode}
                onChange={(e) =>
                  setChangeMode(e.target.value as "FIXED" | "PERCENTAGE")
                }
              >
                <option value="FIXED">Fixed Amount (₹)</option>
                <option value="PERCENTAGE">Percentage (%)</option>
              </Select>
            </div>
            <div>
              <Label>
                {changeMode === "PERCENTAGE" ? "Percentage (%)" : "Amount (₹)"}
              </Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={changeValue}
                onChange={(e) => setChangeValue(e.target.value)}
              />
            </div>
            <div>
              <Label>Mid-Cycle Proration</Label>
              <Select
                value={prorationPolicy}
                onChange={(e) =>
                  setProrationPolicy(
                    e.target.value as "NEXT_FULL_CYCLE" | "PRORATE_MID_CYCLE"
                  )
                }
              >
                <option value="NEXT_FULL_CYCLE">Next Full Cycle</option>
                <option value="PRORATE_MID_CYCLE">Prorate Mid-Cycle</option>
              </Select>
            </div>
          </div>

          <div>
            <Label>Reason</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Annual lease renewal / Market adjustment"
            />
          </div>

          {selected ? (
            <div className="rounded-md border border-[#EAEAEA] bg-[#F7F8F7] p-3 text-xs space-y-1">
              <div className="flex justify-between font-medium">
                <span>
                  Current: {formatINR(selected.monthlyRent)} → New:{" "}
                  <span className="text-[#176B52]">
                    {formatINR(calculatedRevised)}
                  </span>
                </span>
              </div>
              <p className="text-[#737373]">
                <strong>Notification preview:</strong> {liveNotificationPreview}
              </p>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" disabled={loading || !tenancyId}>
              {loading ? "Saving..." : "Save Rent Revision"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
