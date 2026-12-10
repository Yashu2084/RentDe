import type { Metadata } from "next";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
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
    images: [
      {
        url: "/images/rentde-og.jpg",
        width: 1200,
        height: 630,
        alt: "RENTDE — Your Properties. Your Income. Under Control.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RENTDE — Your Properties. Your Income. Under Control.",
    description:
      "Manage your properties, stay ahead of rent payments, track your income and keep every tenancy organized — all from one simple platform.",
    images: ["/images/rentde-og.jpg"],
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
