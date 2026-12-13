"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, Clock, HeartPulse, Wallet } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";

export default function PatientGuidePage() {
  const { locale, t } = useLanguage();

  const copy = {
    en: {
      eyebrow: "Patient Guide",
      title: "Everything to know before and after your visit.",
      sections: [
        {
          icon: ClipboardList,
          title: "Your First Visit",
          body: "Please arrive 10–15 minutes early for registration and medical history review. Bring a list of any current medications or allergies (such as penicillin or anesthetic sensitivities).",
        },
        {
          icon: Clock,
          title: "Preparing for Appointments",
          body: "Eat a light meal before routine appointments unless specifically advised otherwise. Brush your teeth gently beforehand and let our team know if you experience dental anxiety—we work at your pace.",
        },
        {
          icon: HeartPulse,
          title: "Treatment Aftercare",
          body: "After cleanings, extractions, or restorations, you will receive clear verbal and written care instructions. Contact us immediately on +251 912 819 999 if you experience unexpected swelling, persistent bleeding, or severe pain.",
        },
        {
          icon: Wallet,
          title: "Payment & Transparency",
          body: "All treatment estimates are provided in Ethiopian Birr (ETB) before procedures begin. Payment methods (cash, bank transfer, and mobile payment options) are confirmed at reception upon clinic verification.",
        },
      ],
    },
    am: {
      eyebrow: "የታካሚ መመሪያ",
      title: "ከጉብኝትዎ በፊትና በኋላ ማወቅ ያለብዎት።",
      sections: [
        {
          icon: ClipboardList,
          title: "የመጀመሪያ ጉብኝትዎ",
          body: "ለምዝገባና የጤና ታሪክ ግምገማ ከቀጠሮዎ 10-15 ደቂቃ ቀደም ብለው ይምጡ። የሚወስዱትን መድኃኒትና አለርጂ ካለዎት ለሐኪሙ ያሳውቁ።",
        },
        {
          icon: Clock,
          title: "ለቀጠሮ መዘጋጀት",
          body: "በተለየ ሁኔታ ካልተነገርዎት በቀር ከመምጣትዎ በፊት ቀላል ምግብ ይመገቡ። የጥርስ ሕክምና ፍርሃት ካለዎት ለቡድናችን ይንገሩ።",
        },
        {
          icon: HeartPulse,
          title: "ከሕክምና በኋላ የሚደረግ ጥንቃቄ",
          body: "ከማጽዳት፣ ከማውጣት ወይም ከማንኛውም ሕክምና በኋላ ግልጽ የጥንቃቄ መመሪያ ይሰጥዎታል። ያልተጠበቀ እብጠት ወይም ከባድ ህመም ካለ በ+251 912 819 999 ይደውሉ።",
        },
        {
          icon: Wallet,
          title: "ክፍያና ግልጽነት",
          body: "ማንኛውም የሕክምና ግምት በኢትዮጵያ ብር (ETB) ከሕክምና በፊት በግልጽ ይቀርባል።",
        },
      ],
    },
    om: {
      eyebrow: "Qajeelfama Dhukkubsataa",
      title: "Waan daawwannaa duraa fi booda beekuu qabdan.",
      sections: [
        {
          icon: ClipboardList,
          title: "Daawwannaa Jalqabaa",
          body: "Galmee fi seenaa fayyaatiif daqiiqaa 10–15 dursaa dhiyaadhaa. Qoricha fudhattan fi alarjii yoo qabaattan beeksisaa.",
        },
        {
          icon: Clock,
          title: "Qophii Beellamaa",
          body: "Yoo addatti isiniif hin himamne ta'e nyaata salphaa nyaadhaa koottaa.",
        },
        {
          icon: HeartPulse,
          title: "Kunuunsa Yaala Boodaa",
          body: "Erga yaalamtanii booda qajeelfama ifaa fudhattu. Yoo dhukkubbiin cimaan ykn dhiitoo mudate +251 912 819 999 irratti bilbilaa.",
        },
        {
          icon: Wallet,
          title: "Kaffaltii fi Ifatoomina",
          body: "Tilmaamni gatii hundi yaala dura Birrii Itoophiyaa (ETB) tiin isiniif kennama.",
        },
      ],
    },
  }[locale];

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B63CE]">
            {copy.eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-[#0A2540] sm:text-5xl">
            {copy.title}
          </h1>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
            {copy.sections.map((sec) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm"
                >
                  <Icon className="h-6 w-6 text-[#0B63CE]" />
                  <h2 className="mt-4 font-serif text-2xl font-semibold text-[#0A2540]">
                    {sec.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                    {sec.body}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0952AD] transition-colors"
            >
              {t.nav.bookCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

