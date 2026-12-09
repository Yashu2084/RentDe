"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";

export function TenancyLifecycleActions({
  tenancyId,
  status,
  heldDeposit,
}: {
  tenancyId: string;
  status: string;
  heldDeposit: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noticeDate, setNoticeDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [expectedMoveOut, setExpectedMoveOut] = useState("");
  const [actualMoveOut, setActualMoveOut] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [deducted, setDeducted] = useState("0");
  const [refunded, setRefunded] = useState(String(heldDeposit));
  const [deductionReason, setDeductionReason] = useState("");
  const [settlementNotes, setSettlementNotes] = useState("");

  async function callLifecycle(payload: Record<string, unknown>) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/tenancies/${tenancyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Lifecycle update failed");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while updating tenancy.");
    } finally {
      setLoading(false);
    }
  }

  if (status === "ENDED") {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tenancy Lifecycle Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {error ? (
          <div className="rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2 text-xs text-[#B83A3A]">
            {error}
          </div>
        ) : null}

        {status === "UPCOMING" ? (
          <div className="flex items-center justify-between rounded-md border border-[#EAEAEA] p-4">
            <div>
              <p className="text-sm font-medium">Confirm Tenant Move-In</p>
              <p className="text-xs text-[#737373]">
                Marks tenancy as Active and unit as Occupied.
              </p>
            </div>
            <Button
              type="button"
              disabled={loading}
              onClick={() => callLifecycle({ action: "ACTIVATE_MOVE_IN" })}
            >
              Confirm Move-In
            </Button>
          </div>
        ) : null}

        {status === "ACTIVE" ? (
          <div className="space-y-3 rounded-md border border-[#EAEAEA] p-4">
            <p className="text-sm font-medium">Record Move-Out Notice</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Notice Given Date</Label>
                <Input
                  type="date"
                  value={noticeDate}
                  onChange={(e) => setNoticeDate(e.target.value)}
                />
              </div>
              <div>
                <Label>Expected Move-Out Date</Label>
                <Input
                  type="date"
                  value={expectedMoveOut}
                  onChange={(e) => setExpectedMoveOut(e.target.value)}
                />
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={loading || !expectedMoveOut}
              onClick={() =>
                callLifecycle({
                  action: "RECORD_NOTICE",
                  noticeGivenDate: noticeDate,
                  expectedMoveOutDate: expectedMoveOut,
                })
              }
            >
              Record Notice Given
            </Button>
          </div>
        ) : null}

        {status === "NOTICE_GIVEN" ? (
          <div className="flex items-center justify-between rounded-md border border-[#EAEAEA] p-4">
            <div>
              <p className="text-sm font-medium">Mark as Vacating</p>
              <p className="text-xs text-[#737373]">
                Indicates move-out inspection and settlement are underway.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => callLifecycle({ action: "MARK_VACATING" })}
            >
              Mark Vacating
            </Button>
          </div>
        ) : null}

        <div className="space-y-3 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] p-4">
          <p className="text-sm font-semibold">
            Complete Move-Out & Settle Security Deposit (Held: ₹
            {heldDeposit.toLocaleString("en-IN")})
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Actual Move-Out Date</Label>
              <Input
                type="date"
                value={actualMoveOut}
                onChange={(e) => setActualMoveOut(e.target.value)}
              />
            </div>
            <div>
              <Label>Deposit Deductions (₹)</Label>
              <Input
                type="number"
                min={0}
                value={deducted}
                onChange={(e) => {
                  const val = Number(e.target.value || 0);
                  setDeducted(e.target.value);
                  setRefunded(String(Math.max(0, heldDeposit - val)));
                }}
              />
            </div>
            <div>
              <Label>Deposit Refunded (₹)</Label>
              <Input
                type="number"
                min={0}
                value={refunded}
                onChange={(e) => setRefunded(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label>Deduction Reason (if any)</Label>
            <Input
              placeholder="Painting / unpaid electricity / damages"
              value={deductionReason}
              onChange={(e) => setDeductionReason(e.target.value)}
            />
          </div>
          <div>
            <Label>Final Settlement Notes</Label>
            <Textarea
              placeholder="Handover keys collected, final meter reading verified..."
              value={settlementNotes}
              onChange={(e) => setSettlementNotes(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="danger"
            disabled={loading || !actualMoveOut}
            onClick={() =>
              callLifecycle({
                action: "COMPLETE_MOVE_OUT",
                actualMoveOutDate: actualMoveOut,
                finalRentAdjustment: 0,
                utilityAdjustment: 0,
                depositDeductedAmount: Number(deducted || 0),
                depositRefundedAmount: Number(refunded || 0),
                deductionReason: deductionReason || undefined,
                settlementNotes: settlementNotes || undefined,
              })
            }
          >
            Complete Move-Out & Mark Unit Vacant
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
