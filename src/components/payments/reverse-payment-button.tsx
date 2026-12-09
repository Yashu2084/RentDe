"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function ReversePaymentButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleReverse(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/payments/${paymentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reverse payment");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Network error while reversing payment.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Reverse Payment
      </Button>
    );
  }

  return (
    <form
      onSubmit={handleReverse}
      className="space-y-3 rounded-lg border border-[#F3CFCF] bg-[#FCEEEE]/50 p-4"
    >
      <Label>Reversal Reason (Audited)</Label>
      {error ? <p className="text-xs text-[#B83A3A]">{error}</p> : null}
      <Input
        required
        placeholder="e.g., Cheque dishonoured / Duplicate entry"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" size="sm" disabled={loading}>
          {loading ? "Reversing..." : "Confirm Reversal"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
