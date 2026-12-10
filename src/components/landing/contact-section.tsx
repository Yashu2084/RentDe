"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Reveal } from "@/components/ui/reveal";

export function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [portfolioSize, setPortfolioSize] = useState("1-5 properties");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitted(true);
  }

  return (
    <section
      id="contact"
      className="border-b border-[#EAEAEA] bg-[#F7F8F7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
                Contact
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
                Questions about RENTDE or Enterprise portfolios?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
                Have questions about migrating property records, managing larger
                unit counts, or upcoming plans? Share your portfolio requirements
                or start directly with a free owner workspace.
              </p>

              <div className="mt-6 rounded-xl border border-[#EAEAEA] bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#176B52]">
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      Ready to explore right away?
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#737373]">
                      You can create an isolated owner workspace in under a
                      minute and start adding properties and tenants immediately.
                    </p>
                    <Link
                      href="/register"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B52] hover:underline"
                    >
                      Create your workspace
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <Reveal delayMs={80}>
              <div className="rounded-xl border border-[#EAEAEA] bg-white p-6 shadow-subtle sm:p-8">
                {submitted ? (
                  <div className="py-6 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#E9F5EE] text-[#1F7A4D]">
                      <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-[#171717]">
                      Inquiry recorded
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[#737373]">
                      Thank you, {name}. You can also sign up directly to start
                      setting up your properties and tenants right away.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <Link
                        href="/register"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
                      >
                        Get Started Free
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          setMessage("");
                        }}
                        className="inline-flex min-h-[40px] items-center rounded-md border border-[#EAEAEA] bg-white px-4 py-2 text-sm font-medium text-[#171717] hover:bg-[#F7F8F7]"
                      >
                        Send another note
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="contact-name">Your name</Label>
                        <Input
                          id="contact-name"
                          required
                          placeholder="Full name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="contact-email">Work or personal email</Label>
                        <Input
                          id="contact-email"
                          type="email"
                          required
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="contact-portfolio">Portfolio size</Label>
                      <select
                        id="contact-portfolio"
                        value={portfolioSize}
                        onChange={(e) => setPortfolioSize(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 text-sm text-[#171717] focus-visible:border-[#176B52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/25"
                      >
                        <option value="1-5 properties">1–5 properties (Individual Landlord)</option>
                        <option value="6-20 properties">6–20 properties (Growing Portfolio)</option>
                        <option value="20+ properties">20+ properties (Property Management Team)</option>
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="contact-message">How can we help?</Label>
                      <Textarea
                        id="contact-message"
                        required
                        placeholder="Tell us about your properties, units, or questions..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-xs text-[#737373]">
                        We use these details solely to understand your inquiry.
                      </p>
                      <Button type="submit" size="lg">
                        Send Inquiry
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
