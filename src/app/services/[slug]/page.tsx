"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Info } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { SERVICES_DATA } from "@/lib/clinic-data";

function ServiceDetailInner() {
  const params = useParams<{ slug: string }>();
  const { locale, pick, t } = useLanguage();
  const service = SERVICES_DATA.find((s) => s.slug === params.slug);

  if (!service) {
    notFound();
  }

  const labels = {
    en: {
      back: "All Services",
      whatItIs: "What the Treatment Is",
      whoNeedsIt: "Who May Need It",
      assessment: "How Assessment Works",
      process: "Treatment Process",
      benefits: "Benefits & Limitations",
      aftercare: "Aftercare Guidance",
      faqs: "Frequently Asked Questions",
      disclaimer:
        "Medical Notice: Information on this page is educational and does not replace an in-person clinical examination or diagnosis.",
      cta: "Book an Assessment for This Service",
    },
    am: {
      back: "ሁሉም አገልግሎቶች",
      whatItIs: "ሕክምናው ምንድን ነው?",
      whoNeedsIt: "ለማን ያስፈልጋል?",
      assessment: "ምርመራው እንዴት ይሰራል?",
      process: "የሕክምና ሂደት",
      benefits: "ጥቅሞችና ገደቦች",
      aftercare: "ከሕክምና በኋላ የሚደረግ ጥንቃቄ",
      faqs: "ተደጋጋሚ ጥያቄዎች",
      disclaimer:
        "የሕክምና ማሳሰቢያ፡ ይህ መረጃ ለትምህርት ብቻ የቀረበ ሲሆን በአካል የሚደረግ የሐኪም ምርመራን አይተካም።",
      cta: "ለዚህ ሕክምና ቀጠሮ ይያዙ",
    },
    om: {
      back: "Tajaajiloota Hunda",
      whatItIs: "Yaalli Kun Maali?",
      whoNeedsIt: "Eenyufaatu Barbaada?",
      assessment: "Qorannoon Akkamitti Hojjeta?",
      process: "Adeemsa Yaalaa",
      benefits: "Faayidaa fi Daangaa",
      aftercare: "Kunuunsa Yaala Boodaa",
      faqs: "Gaaffiiwwan Yeroo Baay'ee",
      disclaimer:
        "Hubachiisa Yaalaa: Odeeffannoon kun barnootaaf qofa malee qorannoo qaamaa bakka hin bu'u.",
      cta: "Tajaajila Kanaaf Beellama Qabadhaa",
    },
  }[locale];

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-14 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#475569] hover:text-[#0B63CE] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {labels.back}
          </Link>

          <h1 className="mt-4 font-serif text-4xl font-semibold text-[#0A2540] sm:text-5xl">
            {pick(service.title)}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[#475569]">
            {pick(service.shortDesc)}
          </p>

          <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#EEF5FF] p-5 text-xs text-[#334155] flex items-start gap-3">
            <Info className="h-4 w-4 shrink-0 text-[#0B63CE] mt-0.5" />
            <span>{labels.disclaimer}</span>
          </div>

          <div className="mt-12 space-y-12">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                {labels.whatItIs}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                {pick(service.whatItIs)}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                {labels.whoNeedsIt}
              </h2>
              <ul className="mt-4 space-y-3">
                {service.whoNeedsIt.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-[#475569]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B63CE]" />
                    <span>{pick(item)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                {labels.assessment}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                {pick(service.assessmentProcess)}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                {labels.process}
              </h2>
              <ol className="mt-4 space-y-3">
                {service.treatmentSteps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#0F172A] shadow-sm"
                  >
                    <span className="font-serif text-base font-semibold text-[#0B63CE]">
                      0{i + 1}
                    </span>
                    <span>{pick(step)}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                {labels.benefits}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                {pick(service.benefitsAndLimitations)}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                {labels.aftercare}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {service.aftercare.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-[#475569]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B63CE]" />
                    <span>{pick(item)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {service.faqs.length > 0 && (
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#0A2540]">
                  {labels.faqs}
                </h2>
                <div className="mt-4 space-y-4">
                  {service.faqs.map((faq, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
                    >
                      <h3 className="font-serif text-lg font-semibold text-[#0A2540]">
                        {pick(faq.q)}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                        {pick(faq.a)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-14 rounded-3xl bg-[#0A2540] p-8 text-white sm:flex sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold">
                {pick(service.title)}
              </h2>
              <p className="mt-1 text-sm text-[#93C5FD]">
                {t.hero.locationBadge}
              </p>
            </div>
            <Link
              href={`/book?service=${service.slug}`}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0952AD] transition-colors sm:mt-0"
            >
              {labels.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

export default function ServiceDetailPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading service guide...</div>}>
      <ServiceDetailInner />
    </Suspense>
  );
}
