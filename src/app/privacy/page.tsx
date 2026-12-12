import React from "react";
import type { Metadata } from "next";
import { getCurrentAuth } from "@/lib/auth";
import { LandingNavbar } from "@/components/landing/navbar";
import { LandingFooter } from "@/components/landing/footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How RENTDE handles and protects workspace, property, and tenant data.",
};

export default async function PrivacyPage() {
  const auth = await getCurrentAuth();

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171717]">
      <LandingNavbar isAuthenticated={Boolean(auth)} />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717]">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-[#737373]">
          RENTDE is designed for property owners and managers to keep rental
          records organized inside isolated workspaces.
        </p>

        <div className="mt-8 space-y-6 border-t border-[#EAEAEA] pt-8 text-sm leading-relaxed text-[#737373]">
          <section>
            <h2 className="text-base font-semibold text-[#171717]">
              1. Information Stored in Your Workspace
            </h2>
            <p className="mt-2">
              When you register for RENTDE, we store your account details
              (name, email address, optional mobile number, and workspace name)
              along with the property, unit, tenant, invoice, payment, and
              document records you enter into your workspace.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#171717]">
              2. Workspace Isolation & Security
            </h2>
            <p className="mt-2">
              Passwords are stored using cryptographic hashing, sessions use
              HTTP-only cookies, and workspace records are scoped to your
              organization at the application and database query layers.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#171717]">
              3. Data Ownership & Exports
            </h2>
            <p className="mt-2">
              You retain ownership of your property and financial records and
              may export workspace reports in CSV, Excel, or PDF formats from
              the Reports section of your dashboard.
            </p>
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
