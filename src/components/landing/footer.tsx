import React from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function LandingFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#FFFFFF] text-[#171717]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Logo preset="footer" href="/#home" />
            <p className="mt-3 text-xs font-medium tracking-wide text-[#176B52]">
              Your Properties. Your Income. Under Control.
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#737373]">
              RENTDE is a modern rental property management platform helping
              landlords and property managers keep properties, tenants, rent
              collections, and rental income organized in one centralized
              workspace.
            </p>
          </div>

          {/* Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
                Product
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#737373]">
                <li>
                  <Link href="/#features" className="hover:text-[#171717]">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href="/#how-it-works" className="hover:text-[#171717]">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link href="/#showcase" className="hover:text-[#171717]">
                    Product Preview
                  </Link>
                </li>
                <li>
                  <Link href="/#solutions" className="hover:text-[#171717]">
                    Solutions
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#737373]">
                <li>
                  <Link href="/#pricing" className="hover:text-[#171717]">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/#faq" className="hover:text-[#171717]">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/#contact" className="hover:text-[#171717]">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#171717]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-[#171717]">
                    Get Started
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
                Legal
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#737373]">
                <li>
                  <Link href="/privacy" className="hover:text-[#171717]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[#171717]">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#EAEAEA] pt-6 text-xs text-[#737373] sm:flex-row sm:items-center">
          <p>© {currentYear} RENTDE. All rights reserved.</p>
          <p>Your Properties. Your Income. Under Control.</p>
        </div>
      </div>
    </footer>
  );
}
