import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RENTDE — Every property. Every tenant. Every payment. One workspace.",
  description:
    "Production-grade rental property management SaaS platform for Indian landlords and property management companies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-[#F7F8F7] font-sans text-[#171717] antialiased">
        {children}
      </body>
    </html>
  );
}
