import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "RENTDE — Rental Property Management, Without the Chaos.",
    template: "%s | RENTDE",
  },
  description:
    "RENTDE is a modern rental property management platform for landlords and property managers. Manage properties, tenants, rent tracking, revisions, and rental income from one centralized dashboard.",
  keywords: [
    "rental property management",
    "landlord software",
    "rent tracking",
    "tenant management",
    "property management SaaS",
    "RENTDE",
  ],
  openGraph: {
    title: "RENTDE — Your Properties. Your Income. Under Control.",
    description:
      "Manage your properties, stay ahead of rent payments, track your income and keep every tenancy organized — all from one simple platform.",
    type: "website",
    siteName: "RENTDE",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-[#FFFFFF] font-sans text-[#171717] antialiased">
        {children}
      </body>
    </html>
  );
}
