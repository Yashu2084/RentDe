"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils/cn";

const NAV_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Solutions", href: "/#solutions" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Contact", href: "/#contact" },
];

export function LandingNavbar({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-200",
        scrolled
          ? "border-b border-[#EAEAEA] bg-white/95 backdrop-blur-sm shadow-[0_1px_10px_rgba(23,23,23,0.05)]"
          : "border-b border-[#EAEAEA]/80 bg-white"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Logo preset="navbar" href="/#home" priority className="py-1" />

        {/* Center: Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-7"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-md px-1.5 py-1 text-sm font-medium text-[#737373] transition-colors hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/30"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right: Auth Actions */}
        <div className="hidden lg:flex shrink-0 items-center gap-2.5">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white shadow-subtle transition-colors hover:bg-[#125742] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/40"
            >
              Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F7F8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/30"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white shadow-subtle transition-colors hover:bg-[#125742] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/40"
              >
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#EAEAEA] bg-white text-[#171717] transition-colors hover:bg-[#F7F8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/30 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Dropdown Navigation */}
      <div
        id="mobile-nav-menu"
        className={cn(
          "overflow-hidden border-t border-[#EAEAEA] bg-white transition-all duration-200 lg:hidden",
          mobileOpen ? "max-h-[480px] opacity-100" : "max-h-0 border-t-0 opacity-0 pointer-events-none"
        )}
      >
        <nav
          aria-label="Mobile navigation"
          className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[42px] items-center rounded-md px-3 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F7F8F7]"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#EAEAEA] pt-3 sm:grid-cols-2">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#176B52] px-4 text-sm font-medium text-white transition-colors hover:bg-[#125742] sm:col-span-2"
              >
                Dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[#EAEAEA] bg-white px-4 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F7F8F7]"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#176B52] px-4 text-sm font-medium text-white transition-colors hover:bg-[#125742]"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
