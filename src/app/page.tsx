import React from "react";
import { redirect } from "next/navigation";
import { getCurrentAuth } from "@/lib/auth";
import { LandingNavbar } from "@/components/landing/navbar";
import { HeroSection } from "@/components/landing/hero-section";
import { ValueSection } from "@/components/landing/value-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { ProductShowcaseSection } from "@/components/landing/product-showcase-section";
import { SolutionsSection } from "@/components/landing/solutions-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { FaqSection } from "@/components/landing/faq-section";
import { ContactSection } from "@/components/landing/contact-section";
import { FinalCtaSection } from "@/components/landing/cta-section";
import { LandingFooter } from "@/components/landing/footer";

export default async function HomePage() {
  const auth = await getCurrentAuth();
  if (auth) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#171717]">
      <LandingNavbar />
      <main>
        <HeroSection />
        <ValueSection />
        <FeaturesSection />
        <HowItWorksSection />
        <ProductShowcaseSection />
        <SolutionsSection />
        <PricingSection />
        <FaqSection />
        <ContactSection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
