"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
    devResetPath?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", message: data.error || "Request failed" });
        return;
      }
      setStatus({
        type: "success",
        message: data.message,
        devResetPath: data.devResetPath,
      });
    } catch {
      setStatus({ type: "error", message: "Network error. Please retry." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8F7] px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-[#EAEAEA] bg-white p-7 shadow-subtle">
        <div className="mb-6 flex flex-col gap-3">
          <BrandLogo />
          <div>
            <h1 className="text-lg font-semibold text-[#171717]">
              Reset your password
            </h1>
            <p className="mt-1 text-sm text-[#737373]">
              Enter your registered email address to receive a password reset
              link.
            </p>
          </div>
        </div>

        {status ? (
          <div
            className={`mb-4 rounded-md border px-3 py-2 text-xs ${
              status.type === "success"
                ? "border-[#C9E6D5] bg-[#E9F5EE] text-[#1F7A4D]"
                : "border-[#F3CFCF] bg-[#FCEEEE] text-[#B83A3A]"
            }`}
          >
            <p>{status.message}</p>
            {status.devResetPath ? (
              <Link
                href={status.devResetPath}
                className="mt-1 inline-block font-semibold underline"
              >
                Open development reset link
              </Link>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@example.in"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#737373]">
          <Link href="/login" className="font-medium text-[#176B52] hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
