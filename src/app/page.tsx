import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Building2, ReceiptIndianRupee, ShieldCheck, ArrowRight } from "lucide-react";

export default async function HomePage() {
  const auth = await getCurrentAuth();
  if (auth) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171717]">
      <header className="border-b border-[#EAEAEA] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-md px-3.5 py-2 text-sm font-medium text-[#171717] hover:bg-[#F7F8F7]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
            >
              Create workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-md border border-[#C7E0D5] bg-[#EAF3EF] px-2.5 py-1 text-xs font-medium text-[#176B52]">
            Built for Indian Landlords & Property Managers
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#171717] sm:text-5xl">
            Every property. Every tenant. Every payment. One workspace.
          </h1>
          <p className="mt-4 text-base text-[#737373] sm:text-lg">
            Replace scattered spreadsheets, notebooks, and WhatsApp threads with
            an auditable rental ledger, automated monthly invoicing, rent
            revisions, and INR financial reporting.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-md bg-[#176B52] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#125742]"
            >
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-md border border-[#EAEAEA] bg-white px-5 py-2.5 text-sm font-medium text-[#171717] hover:bg-[#F7F8F7]"
            >
              Owner sign in
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-6">
            <Building2 className="h-5 w-5 text-[#176B52]" />
            <h2 className="mt-3 text-sm font-semibold text-[#171717]">
              Multi-Property Portfolio
            </h2>
            <p className="mt-1.5 text-sm text-[#737373]">
              Track residential apartments, independent houses, PGs, shops, and
              commercial buildings with unit-level occupancy and rent defaults.
            </p>
          </div>
          <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-6">
            <ReceiptIndianRupee className="h-5 w-5 text-[#176B52]" />
            <h2 className="mt-3 text-sm font-semibold text-[#171717]">
              Precision INR Rent Ledger
            </h2>
            <p className="mt-1.5 text-sm text-[#737373]">
              Generate monthly invoices, record partial or advance payments,
              issue PDF receipts, and schedule future rent revisions cleanly.
            </p>
          </div>
          <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-6">
            <ShieldCheck className="h-5 w-5 text-[#176B52]" />
            <h2 className="mt-3 text-sm font-semibold text-[#171717]">
              Private Multi-Tenant Security
            </h2>
            <p className="mt-1.5 text-sm text-[#737373]">
              Every workspace is strictly isolated at the server and database
              layer with full audit logs and private document storage.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
