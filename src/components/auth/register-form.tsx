"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

type FieldName =
  | "name"
  | "organizationName"
  | "phone"
  | "email"
  | "password"
  | "confirmPassword";

type FieldErrors = Partial<Record<FieldName, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterForm() {
  const router = useRouter();
  const submittingRef = useRef(false);

  const [name, setName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  function clearFieldError(field: FieldName) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateClientFields(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedOrg = organizationName.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    } else if (trimmedName.length > 100) {
      errors.name = "Full name must be 100 characters or fewer.";
    }

    if (trimmedOrg.length > 0 && trimmedOrg.length < 2) {
      errors.organizationName = "Workspace name must be at least 2 characters.";
    } else if (trimmedOrg.length > 120) {
      errors.organizationName = "Workspace name must be 120 characters or fewer.";
    }

    if (trimmedPhone.length > 20) {
      errors.phone = "Mobile number must be 20 characters or fewer.";
    }

    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }

    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    } else if (password.length > 128) {
      errors.password = "Password must be 128 characters or fewer.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;

    setError(null);
    const localErrors = validateClientFields();
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(Object.values(localErrors)[0] ?? "Please check the highlighted fields.");
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setLoading(true);
    let succeeded = false;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          organizationName: organizationName.trim() || undefined,
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          password,
          confirmPassword,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | {
            error?: string;
            fieldErrors?: FieldErrors;
            issues?: Array<{ path?: Array<string | number>; message?: string }>;
          }
        | null;

      if (!res.ok) {
        const nextFieldErrors: FieldErrors = {};
        if (data?.fieldErrors) {
          for (const [k, v] of Object.entries(data.fieldErrors)) {
            if (typeof v === "string") {
              nextFieldErrors[k as FieldName] = v;
            }
          }
        } else if (Array.isArray(data?.issues)) {
          for (const issue of data.issues) {
            const field = issue.path?.[0];
            if (typeof field === "string" && issue.message && !nextFieldErrors[field as FieldName]) {
              nextFieldErrors[field as FieldName] = issue.message;
            }
          }
        }

        if (res.status === 409) {
          nextFieldErrors.email =
            data?.error || "An account with this email already exists.";
        }

        setFieldErrors(nextFieldErrors);
        setError(
          data?.error ||
            (res.status >= 500
              ? "Our server is temporarily unable to create your account. Please try again."
              : "Registration failed. Please check your details.")
        );
        return;
      }

      succeeded = true;
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating your workspace. Please retry.");
    } finally {
      if (!succeeded) {
        submittingRef.current = false;
        setLoading(false);
      }
    }
  }

  return (
    <AuthShell
      title="Create your RENTDE account"
      description="Set up your owner workspace to organize properties, tenants, and rent."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#176B52] hover:underline"
          >
            Sign In
          </Link>
        </>
      }
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-3 py-2.5 text-xs text-[#B83A3A]"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            required
            minLength={2}
            autoComplete="name"
            placeholder="Rajesh Sharma"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError("name");
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            className="h-10"
          />
          {fieldErrors.name ? (
            <p className="mt-1 text-xs text-[#B83A3A]">{fieldErrors.name}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="organizationName">Workspace name (optional)</Label>
            <Input
              id="organizationName"
              placeholder="Sharma Estates"
              value={organizationName}
              onChange={(e) => {
                setOrganizationName(e.target.value);
                clearFieldError("organizationName");
              }}
              aria-invalid={Boolean(fieldErrors.organizationName)}
              className="h-10"
            />
            {fieldErrors.organizationName ? (
              <p className="mt-1 text-xs text-[#B83A3A]">
                {fieldErrors.organizationName}
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="phone">Mobile number (optional)</Label>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearFieldError("phone");
              }}
              aria-invalid={Boolean(fieldErrors.phone)}
              className="h-10"
            />
            {fieldErrors.phone ? (
              <p className="mt-1 text-xs text-[#B83A3A]">{fieldErrors.phone}</p>
            ) : null}
          </div>
        </div>

        <div>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="rajesh@sharmaestates.in"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            className="h-10"
          />
          {fieldErrors.email ? (
            <p className="mt-1 text-xs text-[#B83A3A]">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="password">Password (minimum 8 characters)</Label>
          <PasswordInput
            id="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            className="h-10"
          />
          {fieldErrors.password ? (
            <p className="mt-1 text-xs text-[#B83A3A]">{fieldErrors.password}</p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <PasswordInput
            id="confirmPassword"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              clearFieldError("confirmPassword");
            }}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            className="h-10"
          />
          {fieldErrors.confirmPassword ? (
            <p className="mt-1 text-xs text-[#B83A3A]">
              {fieldErrors.confirmPassword}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Creating account..." : "Create Account"}
        </Button>
      </form>
    </AuthShell>
  );
}
