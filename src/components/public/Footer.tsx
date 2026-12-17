"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, ArrowUpRight } from "lucide-react";
import { FenanLogo } from "@/components/brand/FenanLogo";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_INFO, SERVICES_DATA } from "@/lib/clinic-data";
import type { Locale } from "@/lib/i18n/types";

export function Footer() {
  const { locale, setLocale, t, pick } = useLanguage();

  return (
    <footer className="bg-[#0A2540] text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-5">
            <FenanLogo variant="light" />
            <p className="text-sm leading-relaxed text-slate-300">
              {t.footer.tagline}
            </p>
            <div className="flex flex-wrap gap-2">
              {(["en", "am", "om"] as Locale[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    locale === code
                      ? "border-[#0B63CE] bg-[#0B63CE] text-white font-semibold"
                      : "border-slate-700 text-slate-300 hover:border-[#0B63CE]"
                  }`}
                >
                  {code === "en" ? "English" : code === "am" ? "አማርኛ" : "Afaan Oromoo"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-blue-300">
              {t.footer.quickLinks}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li><Link href="/about" className="hover:text-white">{t.nav.about}</Link></li>
              <li><Link href="/smile-gallery" className="hover:text-white">{t.nav.gallery}</Link></li>
              <li><Link href="/patient-guide" className="hover:text-white">{t.nav.guide}</Link></li>
              <li><Link href="/journal" className="hover:text-white">{t.nav.journal}</Link></li>
              <li><Link href="/feedback" className="hover:text-white">Patient Feedback</Link></li>
              <li><Link href="/contact" className="hover:text-white">{t.nav.contact}</Link></li>
              <li><Link href="/book" className="hover:text-white">{t.nav.bookCta}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-blue-300">
              {t.footer.servicesTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {SERVICES_DATA.map((svc) => (
                <li key={svc.slug}>
                  <Link href={`/services/${svc.slug}`} className="hover:text-white">
                    {pick(svc.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-blue-300">
              {t.footer.connectTitle}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0B63CE]" />
                <span>{pick(CLINIC_INFO.address)}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#0B63CE]" />
                <a href={CLINIC_INFO.phoneTel} className="font-mono text-xs hover:text-white">
                  {CLINIC_INFO.phoneInternational}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#0B63CE]" />
                <a href={`mailto:${CLINIC_INFO.email}`} className="hover:text-white">
                  {CLINIC_INFO.email}
                </a>
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <a
                href={CLINIC_INFO.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-slate-700 px-3 py-1.5 hover:border-[#0B63CE]"
              >
                Instagram <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={CLINIC_INFO.social.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-slate-700 px-3 py-1.5 hover:border-[#0B63CE]"
              >
                Telegram <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={CLINIC_INFO.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-slate-700 px-3 py-1.5 hover:border-[#0B63CE]"
              >
                Facebook <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={CLINIC_INFO.social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-slate-700 px-3 py-1.5 hover:border-[#0B63CE]"
              >
                TikTok <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 Fenan Dental Clinic (ፌናን የጥርስ ክሊኒክ). {t.footer.rights}</p>
          <Link href="/privacy" className="hover:text-white">
            {t.footer.privacy}
          </Link>
        </div>
      </div>
    </footer>
  );
}
