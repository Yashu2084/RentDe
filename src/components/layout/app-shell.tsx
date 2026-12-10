"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  FileCheck2,
  ReceiptIndianRupee,
  Wallet,
  TrendingUp,
  Bell,
  FolderClosed,
  BarChart3,
  Wrench,
  CircleDollarSign,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils/cn";

interface AppShellProps {
  user: {
    name: string;
    email: string;
  };
  organization: {
    name: string;
    isDemo: boolean;
  };
  unreadNotifications?: number;
  children: React.ReactNode;
}

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/properties", label: "Properties", icon: Building2 },
      { href: "/tenants", label: "Tenants", icon: Users },
      { href: "/tenancies", label: "Tenancies", icon: FileCheck2 },
    ],
  },
  {
    label: "Billing & Ledger",
    items: [
      { href: "/rent", label: "Rent & Invoices", icon: ReceiptIndianRupee },
      { href: "/payments", label: "Payments", icon: Wallet },
      { href: "/rent-revisions", label: "Rent Revisions", icon: TrendingUp },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/documents", label: "Documents", icon: FolderClosed },
      { href: "/maintenance", label: "Maintenance", icon: Wrench },
      { href: "/expenses", label: "Expenses", icon: CircleDollarSign },
      { href: "/reports", label: "Reports", icon: BarChart3 },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell({
  user,
  organization,
  unreadNotifications = 0,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setMobileSearchOpen(false);
    router.push(`/dashboard?q=${encodeURIComponent(q)}`);
  }

  const renderNav = (collapsed = false, onNavigate?: () => void) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!collapsed ? (
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
              {group.label}
            </p>
          ) : null}
          <div className={cn("space-y-0.5", !collapsed ? "mt-1.5" : "")}>
            {group.items.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  pathname.startsWith(`${item.href}/`));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex items-center rounded-md py-2 text-sm font-medium transition-colors",
                    collapsed
                      ? "justify-center px-2"
                      : "justify-between px-2.5",
                    active
                      ? "bg-[#EAF3EF] text-[#176B52]"
                      : "text-[#171717]/80 hover:bg-[#F7F8F7] hover:text-[#171717]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#176B52]" : "text-[#737373]"
                      )}
                    />
                    {!collapsed ? <span>{item.label}</span> : null}
                  </span>
                  {!collapsed &&
                  item.href === "/notifications" &&
                  unreadNotifications > 0 ? (
                    <span className="rounded-full bg-[#176B52] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {unreadNotifications > 99 ? "99+" : unreadNotifications}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8F7] text-[#171717]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#EAEAEA] bg-white transition-all duration-200",
          sidebarCollapsed ? "lg:w-[72px]" : "lg:w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-[#EAEAEA]",
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          <Logo
            preset="sidebar"
            variant={sidebarCollapsed ? "icon" : "full"}
            href="/dashboard"
            priority
          />
          {!sidebarCollapsed && organization.isDemo ? (
            <span className="rounded bg-[#FDF6E7] px-1.5 py-0.5 text-[10px] font-semibold text-[#9C6514]">
              DEMO
            </span>
          ) : null}
        </div>

        <div
          className={cn(
            "flex items-center border-b border-[#EAEAEA] py-2.5",
            sidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          {!sidebarCollapsed ? (
            <div className="min-w-0 pr-2">
              <p className="text-[11px] font-medium text-[#737373]">
                Workspace
              </p>
              <p className="truncate text-xs font-semibold text-[#171717]">
                {organization.name}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1.5 text-[#737373] transition-colors hover:bg-[#F7F8F7] hover:text-[#171717]"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {renderNav(sidebarCollapsed)}

        <div className="border-t border-[#EAEAEA] p-3">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign out"
              aria-label="Sign out"
              className="flex w-full items-center justify-center rounded-md bg-[#F7F8F7] p-2 text-[#737373] hover:bg-[#EAEAEA]/60 hover:text-[#171717]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-md bg-[#F7F8F7] px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#171717]">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-[#737373]">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded p-1.5 text-[#737373] hover:bg-white hover:text-[#171717]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[#EAEAEA] bg-white">
            <div className="flex h-16 items-center justify-between border-b border-[#EAEAEA] px-4">
              <Logo preset="sidebar" href="/dashboard" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-[#737373] hover:bg-[#F7F8F7]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNav(false, () => setMobileOpen(false))}
            <div className="border-t border-[#EAEAEA] p-3">
              <div className="mb-2.5 px-1">
                <p className="truncate text-xs font-semibold text-[#171717]">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-[#737373]">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#EAEAEA] bg-white px-3 py-2 text-sm font-medium text-[#171717]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col pb-16 transition-all duration-200 lg:pb-0",
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-64"
        )}
      >
        <header className="sticky top-0 z-30 border-b border-[#EAEAEA] bg-white">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#737373] hover:bg-[#F7F8F7] lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              {/* Mobile / Tablet Header Brand Logo */}
              <Logo
                preset="mobile-header"
                href="/dashboard"
                priority
                className="lg:hidden"
              />

              {/* Desktop / Tablet Search */}
              <form
                onSubmit={handleSearchSubmit}
                className="relative hidden w-full max-w-md sm:block"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search properties, units, tenants, receipts..."
                  className="h-9 w-full rounded-md border border-[#EAEAEA] bg-[#F7F8F7] pl-9 pr-3 text-sm text-[#171717] placeholder:text-[#737373] focus:border-[#176B52] focus:bg-white focus:outline-none"
                />
              </form>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="Toggle search"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#EAEAEA] bg-white text-[#737373] hover:bg-[#F7F8F7] hover:text-[#171717] sm:hidden"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link
                href="/payments/new"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#125742]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Record Payment
              </Link>

              <Link
                href="/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#EAEAEA] bg-white text-[#737373] hover:bg-[#F7F8F7] hover:text-[#171717]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotifications > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#176B52] px-1 text-[10px] font-semibold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                ) : null}
              </Link>
            </div>
          </div>

          {/* Expandable Mobile Search Row */}
          {mobileSearchOpen ? (
            <form
              onSubmit={handleSearchSubmit}
              className="border-t border-[#EAEAEA] bg-white px-3 py-2.5 sm:hidden"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search properties, units, tenants..."
                  className="h-9 w-full rounded-md border border-[#EAEAEA] bg-[#F7F8F7] pl-9 pr-3 text-sm text-[#171717] placeholder:text-[#737373] focus:border-[#176B52] focus:bg-white focus:outline-none"
                />
              </div>
            </form>
          ) : null}
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex h-14 items-center justify-around border-t border-[#EAEAEA] bg-white lg:hidden">
        {[
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/properties", label: "Properties", icon: Building2 },
          { href: "/tenants", label: "Tenants", icon: Users },
          { href: "/rent", label: "Rent", icon: ReceiptIndianRupee },
          { href: "/payments", label: "Payments", icon: Wallet },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-medium",
                active ? "text-[#176B52]" : "text-[#737373]"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
