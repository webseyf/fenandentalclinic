"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_VIDEOS } from "@/lib/clinic-data";

export default function ClinicVideosPage() {
  const { t, pick } = useLanguage();
  const [filter, setFilter] = useState<string>("all");

  const categories = ["all", ...Array.from(new Set(CLINIC_VIDEOS.map((v) => v.category.en)))];
  const filtered =
    filter === "all"
      ? CLINIC_VIDEOS
      : CLINIC_VIDEOS.filter((v) => v.category.en === filter);

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
            {t.gallerySection.eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-bold text-[#0A2540] sm:text-5xl">
            {t.gallerySection.title}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#475569]">
            {t.gallerySection.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  filter === cat
                    ? "bg-[#0B63CE] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0B63CE]"
                }`}
              >
                {cat === "all" ? "All Videos" : cat}
              </button>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((vid) => (
              <article
                key={vid.id}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm flex flex-col"
              >
                <div className="aspect-[9/15] w-full bg-[#0A2540]">
                  <video
                    src={vid.src}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0B63CE]">
                    {pick(vid.category)}
                  </span>
                  <h2 className="mt-1 text-sm font-bold text-[#0A2540]">
                    {pick(vid.title)}
                  </h2>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-10 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs leading-relaxed text-[#475569] flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#0B63CE]" />
            <span>{t.gallerySection.disclaimer}</span>
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#094FA6]"
            >
              {t.hero.primaryCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
