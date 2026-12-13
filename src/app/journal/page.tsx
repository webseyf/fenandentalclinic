"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { JOURNAL_ARTICLES } from "@/lib/clinic-data";

export default function JournalPage() {
  const { locale, pick } = useLanguage();

  const header = {
    en: {
      eyebrow: "Fenan Dental Journal",
      title: "Educational guides for lifelong oral health.",
      subtitle:
        "Clear, medically responsible articles on oral hygiene, implants, orthodontics, and modern restorations.",
      read: "Read Article",
    },
    am: {
      eyebrow: "የፌናን የጤና መጽሔት",
      title: "ለዘላቂ የአፍ ጤንነት ትምህርታዊ ጽሑፎች።",
      subtitle: "ስለ አፍ ንጽሕና፣ የጥርስ ተከላ፣ ብሬስ እና ዘመናዊ እድሳት ግልጽ መረጃዎች።",
      read: "ሙሉውን ያንብቡ",
    },
    om: {
      eyebrow: "Barruulee Fayyaa Fenaan",
      title: "Barnoota fayyaa afaanii fi ilkaanii.",
      subtitle: "Qulqullina afaanii, ilkaan dhaabuu, braces fi haaromsa irratti barreeffamoota ifaa.",
      read: "Dubbisaa",
    },
  }[locale];

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B63CE]">
            {header.eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold text-[#0A2540] sm:text-5xl">
            {header.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#475569]">{header.subtitle}</p>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
            {JOURNAL_ARTICLES.map((art) => (
              <Link
                key={art.slug}
                href={`/journal/${art.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm transition-all hover:border-[#0B63CE] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span className="font-semibold uppercase tracking-wider text-[#0B63CE]">
                      {pick(art.category)}
                    </span>
                    <span>{art.readTime}</span>
                  </div>
                  <h2 className="mt-3 font-serif text-2xl font-semibold text-[#0A2540]">
                    {pick(art.title)}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                    {pick(art.excerpt)}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B63CE]">
                  {header.read}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

