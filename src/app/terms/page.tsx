import React from "react";
import type { Metadata } from "next";
import { getCurrentAuth } from "@/lib/auth";
import { LandingNavbar } from "@/components/landing/navbar";
import { LandingFooter } from "@/components/landing/footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing access to and use of the RENTDE platform.",
};

export default async function TermsPage() {
  const auth = await getCurrentAuth();

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171717]">
      <LandingNavbar isAuthenticated={Boolean(auth)} />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
          Legal
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717]">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm text-[#737373]">
          These terms govern your use of the RENTDE rental property management
          workspace.
        </p>

        <div className="mt-8 space-y-6 border-t border-[#EAEAEA] pt-8 text-sm leading-relaxed text-[#737373]">
          <section>
            <h2 className="text-base font-semibold text-[#171717]">
              1. Workspace Access & Account Responsibility
            </h2>
            <p className="mt-2">
              You are responsible for maintaining the confidentiality of your
              login credentials and for all property, tenant, and payment records
              managed inside your workspace.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#171717]">
              2. Permitted Use
            </h2>
            <p className="mt-2">
              RENTDE is provided as a record-keeping and management workspace for
              landlords and property managers. You agree to enter accurate
              tenancy and rental data in compliance with applicable local laws.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[#171717]">
              3. Service Availability
            </h2>
            <p className="mt-2">
              Features and subscription plans may evolve over time. Notice of
              any paid plan introductions will be communicated clearly before
              billing changes take effect.
            </p>
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
