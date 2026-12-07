"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { FenanLogo } from "@/components/brand/FenanLogo";
import { useLanguage } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";

const LANG_OPTIONS: { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "am", label: "አማ" },
  { code: "om", label: "OM" },
];

export function Navbar() {
  const { locale, setLocale, t } = useLanguage();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/about", label: t.nav.about },
    { href: "/services", label: t.nav.services },
    { href: "/smile-gallery", label: t.nav.gallery },
    { href: "/patient-guide", label: t.nav.guide },
    { href: "/journal", label: t.nav.journal },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Fenan Dental Clinic Home">
          <FenanLogo variant="dark" />
        </Link>

        <nav className="hidden lg:flex items-center gap-6" aria-label="Main">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? "text-[#0B63CE] font-semibold"
                    : "text-[#475569] hover:text-[#0A2540]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div
            className="hidden sm:flex items-center rounded-full border border-[#E2E8F0] bg-[#F7F9FC] p-0.5"
            role="group"
            aria-label="Language selector"
          >
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLocale(opt.code)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  locale === opt.code
                    ? "bg-[#0B63CE] text-white"
                    : "text-[#475569] hover:text-[#0A2540]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Link
            href="/book"
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-[#0B63CE] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#094FA6] focus:outline-none focus:ring-2 focus:ring-[#0B63CE]/40"
          >
            {t.nav.bookCta}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#0A2540]"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4">
          <div className="mb-3 flex items-center gap-2">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLocale(opt.code)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  locale === opt.code
                    ? "bg-[#0B63CE] text-white"
                    : "border border-[#E2E8F0] text-[#475569]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F7F9FC]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/book"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-full bg-[#0B63CE] px-5 py-3 text-sm font-semibold text-white"
            >
              {t.nav.bookCta}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
