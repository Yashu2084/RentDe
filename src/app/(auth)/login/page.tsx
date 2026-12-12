import React from "react";
import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const auth = await getCurrentAuth();
  if (auth) {
    redirect("/dashboard");
  }

  return <LoginForm />;
}
