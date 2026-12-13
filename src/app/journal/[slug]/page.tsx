"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { JOURNAL_ARTICLES } from "@/lib/clinic-data";

function JournalArticleInner() {
  const params = useParams<{ slug: string }>();
  const { locale, pick, t } = useLanguage();
  const article = JOURNAL_ARTICLES.find((a) => a.slug === params.slug);

  if (!article) {
    notFound();
  }

  return (
    <PublicShell>
      <article className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/journal"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#475569] hover:text-[#0B63CE] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.nav.journal}
          </Link>

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#0B63CE]">
            {pick(article.category)} · {article.readTime}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight text-[#0A2540] sm:text-5xl">
            {pick(article.title)}
          </h1>

          <div className="mt-8 space-y-6 text-base leading-relaxed text-[#1E293B]">
            {(article.body[locale] || article.body.en).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-[#0A2540]">
              {t.hero.tagline}
            </p>
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0952AD] transition-colors"
            >
              {t.nav.bookCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </article>
    </PublicShell>
  );
}

export default function JournalArticlePage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading article...</div>}>
      <JournalArticleInner />
    </Suspense>
  );
}

