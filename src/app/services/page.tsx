"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { SERVICES_DATA } from "@/lib/clinic-data";

interface PublicServiceRow {
  id: string;
  slug: string;
  nameEn: string;
  nameAm: string;
  nameOm: string;
  category: string;
  descriptionEn: string | null;
  defaultDurationMin: number;
}

export default function ServicesPage() {
  const { locale, t, pick } = useLanguage();
  const [liveServices, setLiveServices] = useState<PublicServiceRow[]>([]);

  useEffect(() => {
    fetch("/api/public/booking-options")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.services) setLiveServices(d.services);
      })
      .catch(() => {});
  }, []);

  const staticSlugs = new Set(SERVICES_DATA.map((s) => s.slug));
  const extraServices = liveServices.filter((s) => !staticSlugs.has(s.slug));

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
            {t.servicesSection.eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold text-[#0A2540] sm:text-5xl">
            {t.servicesSection.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[#475569]">
            {t.servicesSection.subtitle}
          </p>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES_DATA.map((svc, idx) => (
              <Link
                key={svc.slug}
                href={`/services/${svc.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-7 transition-all hover:-translate-y-0.5 hover:border-[#0B63CE] hover:shadow-md"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-[#0B63CE]">
                    0{idx + 1}
                  </span>
                  <h2 className="mt-2 text-2xl font-bold text-[#0A2540]">
                    {pick(svc.title)}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                    {pick(svc.shortDesc)}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B63CE]">
                  {t.servicesSection.learnMore}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}

            {extraServices.map((svc, idx) => {
              const title =
                locale === "am" ? svc.nameAm : locale === "om" ? svc.nameOm : svc.nameEn;
              return (
                <Link
                  key={svc.id}
                  href={`/book?service=${svc.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-7 transition-all hover:-translate-y-0.5 hover:border-[#0B63CE] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#0B63CE]">
                        {String(SERVICES_DATA.length + idx + 1).padStart(2, "0")}
                      </span>
                      <span className="rounded-full bg-[#EAF2FD] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B63CE]">
                        {svc.category}
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl font-bold text-[#0A2540]">{title}</h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                      {svc.descriptionEn ||
                        "In-person clinical evaluation and individualized treatment plan."}
                    </p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B63CE]">
                    Book Consultation
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
