import React from "react";
import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { RegisterForm } from "@/components/auth/register-form";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const auth = await getCurrentAuth();
  if (auth) {
    redirect("/dashboard");
  }

  return <RegisterForm />;
}
