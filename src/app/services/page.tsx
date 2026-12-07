"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { SERVICES_DATA } from "@/lib/clinic-data";

export default function ServicesPage() {
  const { t, pick } = useLanguage();

  return (
    <PublicShell>
      <section className="border-b border-[#DDD5C7] bg-[#FAF7F2] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B88E3D]">
            {t.servicesSection.eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold text-[#123524] sm:text-5xl">
            {t.servicesSection.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#55615B]">
            {t.servicesSection.subtitle}
          </p>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES_DATA.map((svc, idx) => (
              <Link
                key={svc.slug}
                href={`/services/${svc.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#DDD5C7] bg-white/75 p-7 transition-all hover:border-[#123524]"
              >
                <div>
                  <span className="font-serif text-sm font-semibold text-[#B88E3D]">
                    0{idx + 1}
                  </span>
                  <h2 className="mt-2 font-serif text-2xl font-semibold text-[#123524]">
                    {pick(svc.title)}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#55615B]">
                    {pick(svc.shortDesc)}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#123524]">
                  {t.servicesSection.learnMore}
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

