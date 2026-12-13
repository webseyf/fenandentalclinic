"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  ShieldCheck,
  Star,
  Quote,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_INFO, CLINIC_VIDEOS, SERVICES_DATA } from "@/lib/clinic-data";

interface PublicTestimonial {
  id: string;
  rating: number;
  message: string;
  authorLabel: string;
  serviceSlug: string | null;
  publishedAt: string;
}

export function HomePageClient() {
  const { t, pick } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>([]);
  const [showTestimonials, setShowTestimonials] = useState(true);

  useEffect(() => {
    fetch("/api/public/feedback")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setTestimonials(d.testimonials || []);
          setShowTestimonials(d.showTestimonialsOnHome ?? true);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <PublicShell>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#F7F9FC]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DBEAFE] bg-[#EAF2FD] px-4 py-1.5 text-xs font-semibold text-[#0B63CE]">
              <span className="h-2 w-2 rounded-full bg-[#D9232E]" />
              <span>{t.hero.eyebrow}</span>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0B63CE]">
                {t.hero.welcome}
              </p>
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-[#0A2540] sm:text-5xl lg:text-[3.5rem]">
                {t.hero.headline}
              </h1>
            </div>

            {/* Trilingual signature line */}
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 border-l-2 border-[#D9232E] pl-4 text-xs font-medium text-[#475569]">
              <span>Patient-centered dental care.</span>
              <span>ለፈገግታዎ የሚያስብ የጥርስ ክብካቤ</span>
              <span>Kunuunsa ilkaanii isiniif mijatu</span>
            </div>

            <p className="max-w-xl text-base leading-relaxed text-[#475569]">
              {t.hero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#094FA6] focus:outline-none focus:ring-2 focus:ring-[#0B63CE]/40"
              >
                {t.hero.primaryCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-6 py-3.5 text-sm font-semibold text-[#0A2540] transition-colors hover:border-[#0B63CE] hover:text-[#0B63CE]"
              >
                {t.hero.secondaryCta}
              </Link>
            </div>
          </div>

          {/* Right Hero Suite Image */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/12] overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-xl">
              <Image
                src="/images/clinic/clinic-suite-hero.jpg"
                alt="Modern dental treatment suite at Fenan Dental Clinic in Addis Ababa"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540]/75 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                    {CLINIC_INFO.founder}
                  </p>
                  <p className="text-lg font-semibold">{t.hero.tagline}</p>
                </div>
                <a
                  href={CLINIC_INFO.phoneTel}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-mono text-xs font-semibold text-[#0A2540] hover:bg-blue-50"
                >
                  <Phone className="h-3.5 w-3.5 text-[#0B63CE]" />
                  {CLINIC_INFO.phoneDisplay}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OUR PHILOSOPHY (WITH REAL CLINIC EXTERIOR PHOTO) */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-22">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-[#E2E8F0] shadow-md">
              <Image
                src="/images/clinic/clinic-exterior-real.jpg"
                alt="Fenan Dental Clinic exterior in Goro Adebabay showing ፌናን የጥርስ ክሊኒክ sign"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 42vw"
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-[#0A2540]/90 px-3.5 py-1 text-xs font-semibold text-white">
                ፌናን የጥርስ ክሊኒክ · Goro Adebabay
              </span>
            </div>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
              {t.intro.eyebrow}
            </p>
            <h2 className="text-3xl font-bold leading-tight text-[#0A2540] sm:text-4xl">
              {t.intro.title}
            </h2>
            <p className="text-base leading-relaxed text-[#475569]">{t.intro.p1}</p>
            <p className="text-base leading-relaxed text-[#475569]">{t.intro.p2}</p>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B63CE] hover:text-[#0A2540]"
            >
              {t.intro.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. SERVICES */}
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
                {t.servicesSection.eyebrow}
              </p>
              <h2 className="mt-2.5 text-3xl font-bold text-[#0A2540] sm:text-4xl">
                {t.servicesSection.title}
              </h2>
              <p className="mt-3 max-w-xl text-base text-[#475569]">
                {t.servicesSection.subtitle}
              </p>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end">
              <div className="relative h-32 w-full max-w-sm overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                <Image
                  src="/images/clinic/dental-craft-macro.jpg"
                  alt="Zirconia ceramic crowns and dental implant craftsmanship"
                  fill
                  className="object-cover"
                  sizes="384px"
                />
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES_DATA.map((svc, idx) => (
              <Link
                key={svc.slug}
                href={`/services/${svc.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-7 transition-all hover:-translate-y-0.5 hover:border-[#0B63CE] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#0B63CE]">
                      0{idx + 1}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#0B63CE] opacity-50 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-[#0A2540]">
                    {pick(svc.title)}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                    {pick(svc.shortDesc)}
                  </p>
                </div>
                <span className="mt-6 text-xs font-semibold text-[#0B63CE]">
                  {t.servicesSection.learnMore}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. WHY FENAN */}
      <section className="bg-[#0A2540] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
              {t.whyFenan.eyebrow}
            </p>
            <h2 className="mt-2.5 text-3xl font-bold sm:text-4xl">
              {t.whyFenan.title}
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.whyFenan.items.map((item) => (
              <div key={item.title} className="border-t border-slate-700 pt-6">
                <CheckCircle2 className="h-5 w-5 text-[#0B63CE]" />
                <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. MEET DR. NATINAEL EMITO (HIGH-RES PORTRAIT) */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-22">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3.2] overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#F7F9FC] shadow-md">
              <Image
                src="/images/clinic/dr-natinael-emito.webp"
                alt="Dr. Natinael Emito — Founder of Fenan Dental Clinic"
                fill
                className="object-cover object-top"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
              {t.founderSection.eyebrow}
            </p>
            <h2 className="text-3xl font-bold text-[#0A2540] sm:text-4xl">
              {CLINIC_INFO.founder}
            </h2>
            <p className="text-sm font-semibold text-[#D9232E]">
              {t.founderSection.role}
            </p>
            <p className="text-base leading-relaxed text-[#475569]">
              {t.founderSection.bio}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#094FA6]"
              >
                {t.intro.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] px-6 py-2.5 text-sm font-semibold text-[#0A2540] hover:border-[#0B63CE]"
              >
                {t.nav.bookCta}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. OUR VIDEOS (LOCAL MP4 PLAYERS — NO EXTERNAL EMBEDS) */}
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
                {t.gallerySection.eyebrow}
              </p>
              <h2 className="mt-2.5 text-3xl font-bold text-[#0A2540] sm:text-4xl">
                {t.gallerySection.title}
              </h2>
              <p className="mt-2 text-base text-[#475569]">
                {t.gallerySection.subtitle}
              </p>
            </div>
            <Link
              href="/smile-gallery"
              className="inline-flex items-center gap-2 self-start rounded-full bg-[#0A2540] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B63CE] transition-colors"
            >
              {t.gallerySection.cta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CLINIC_VIDEOS.slice(0, 4).map((vid) => (
              <div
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
                  <h3 className="mt-1 text-sm font-bold text-[#0A2540]">
                    {pick(vid.title)}
                  </h3>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 flex items-center gap-2 text-xs text-[#475569]">
            <ShieldCheck className="h-4 w-4 text-[#0B63CE]" />
            {t.gallerySection.disclaimer}
          </p>
        </div>
      </section>

      {/* 7. PATIENT JOURNEY */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
              {t.journey.eyebrow}
            </p>
            <h2 className="mt-2.5 text-3xl font-bold text-[#0A2540] sm:text-4xl">
              {t.journey.title}
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-5">
            {t.journey.steps.map((st) => (
              <div key={st.step} className="border-t-2 border-[#0B63CE] pt-5">
                <span className="font-mono text-sm font-bold text-[#D9232E]">
                  {st.step}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0A2540]">{st.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7b. APPROVED PATIENT TESTIMONIALS */}
      {showTestimonials && testimonials.length > 0 && (
        <section className="border-b border-[#E2E8F0] bg-[#F7F9FC]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
                  Patient Experiences
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#0A2540] sm:text-4xl">
                  What Our Patients Say
                </h2>
              </div>
              <Link
                href="/feedback"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B63CE] hover:underline"
              >
                Share Your Experience <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: item.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-4 w-4 fill-amber-400 text-amber-400"
                          />
                        ))}
                      </div>
                      <Quote className="h-4 w-4 text-[#0B63CE]/40" />
                    </div>
                    <p className="text-sm leading-relaxed text-[#475569]">
                      &ldquo;{item.message}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 border-t border-[#F1F5F9] pt-3 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0A2540]">{item.authorLabel}</span>
                    <span className="text-[#64748B]">
                      {new Date(item.publishedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. FAQ */}
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
            {t.faq.eyebrow}
          </p>
          <h2 className="mt-2.5 text-3xl font-bold text-[#0A2540] sm:text-4xl">
            {t.faq.title}
          </h2>

          <div className="mt-8 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="text-lg font-semibold text-[#0A2540]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#0B63CE] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. LOCATION & CONTACT (CLEAN INFO + GOOGLE MAP ONLY) */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
              {t.contactSection.eyebrow}
            </p>
            <h2 className="text-3xl font-bold text-[#0A2540] sm:text-4xl">
              {t.contactSection.title}
            </h2>

            <div className="space-y-4 border-t border-[#E2E8F0] pt-6 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                <div>
                  <p className="font-semibold text-[#0A2540]">
                    {t.contactSection.addressLabel}
                  </p>
                  <p className="text-[#475569]">{pick(CLINIC_INFO.address)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                <div>
                  <p className="font-semibold text-[#0A2540]">
                    {t.contactSection.phoneLabel}
                  </p>
                  <a
                    href={CLINIC_INFO.phoneTel}
                    className="font-mono text-xs text-[#475569] hover:text-[#0B63CE]"
                  >
                    {CLINIC_INFO.phoneInternational} ({CLINIC_INFO.phoneDisplay})
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                <div>
                  <p className="font-semibold text-[#0A2540]">
                    {t.contactSection.emailLabel}
                  </p>
                  <a
                    href={`mailto:${CLINIC_INFO.email}`}
                    className="text-[#475569] hover:text-[#0B63CE]"
                  >
                    {CLINIC_INFO.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                <div>
                  <p className="font-semibold text-[#0A2540]">
                    {t.contactSection.hoursLabel}
                  </p>
                  <p className="text-[#475569]">{pick(CLINIC_INFO.hours)}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-6 py-3 text-sm font-semibold text-white hover:bg-[#094FA6]"
              >
                {t.contactSection.bookNow}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={CLINIC_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#25D366] px-5 py-3 text-sm font-semibold text-[#15803D] hover:bg-[#25D366]/10"
              >
                <MessageCircle className="h-4 w-4" />
                {t.contactSection.whatsappNow}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="h-80 lg:h-full min-h-[340px] overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#F7F9FC]">
              <iframe
                title="Fenan Dental Clinic — Goro Adebabay, Addis Ababa"
                src={CLINIC_INFO.mapsEmbedUrl}
                className="h-full min-h-[340px] w-full border-0"
                loading="lazy"
              />
            </div>
            <a
              href={CLINIC_INFO.mapsShortUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B63CE] hover:underline"
            >
              Open Exact Location in Google Maps
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
