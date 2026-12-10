"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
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
    <AuthShell
      title="Reset your password"
      description="Enter your registered email address to receive a password reset link."
      footer={
        <Link
          href="/login"
          className="font-semibold text-[#176B52] hover:underline"
        >
          Back to Sign In
        </Link>
      }
    >
      {status ? (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={`mb-4 rounded-md border px-3 py-2.5 text-xs ${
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
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@example.in"
            className="h-10"
          />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
      </form>
    </AuthShell>
  );
}
