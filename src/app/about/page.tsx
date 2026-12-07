"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShieldCheck, HeartHandshake, Sparkles, CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_INFO } from "@/lib/clinic-data";

export default function AboutPage() {
  const { locale } = useLanguage();

  const copy = {
    en: {
      eyebrow: "About Fenan Dental Clinic · ስለ ፌናን የጥርስ ክሊኒክ",
      title: "Patient-centered dentistry in the heart of Goro Adebabay, Addis Ababa.",
      lead: "Founded by Dr. Natinael Emito, Fenan Dental Clinic was built to replace dental anxiety with clarity, strict clinical hygiene, and warm Ethiopian hospitality.",
      storyTitle: "Our Story & Approach",
      storyP1:
        "Too often, patients postpone dental visits because they worry about rushed consultations, unclear treatment costs, or uncomfortable procedures. At Fenan Dental Clinic in Goro Adebabay, we designed every step of the visit around unhurried communication.",
      storyP2:
        "From routine ultrasonic cleanings and preventive checkups to orthodontic braces, dental implants, and metal-free zirconia crowns, every patient receives an in-person clinical examination, diagnostic review, and clear ETB treatment options before care begins.",
      missionTitle: "Our Mission",
      missionBody:
        "To deliver evidence-guided preventive, restorative, and orthodontic dental care in a calm, spotless environment where patients understand and approve every step of their treatment.",
      visionTitle: "Our Vision",
      visionBody:
        "To be a trusted neighborhood dental home in Addis Ababa recognized for ethical clinical standards, modern restorative craftsmanship, and lasting oral health.",
      standardsTitle: "Clinical & Hygiene Standards",
      standards: [
        "Instrument sterilization protocols and single-use protective barriers for every patient.",
        "Structured FDI dental charting and documented treatment plans prior to procedures.",
        "Trilingual care team serving patients fluently in English, Amharic (አማርኛ), and Afaan Oromoo.",
        "Transparent Ethiopian Birr (ETB) estimates with clear follow-up and recall schedules.",
      ],
      values: [
        {
          title: "Honest Clinical Guidance",
          desc: "We recommend only treatments supported by your clinical examination and diagnostic findings.",
        },
        {
          title: "Hygiene & Safety First",
          desc: "Strict sterilization protocols and clean treatment suites for your peace of mind.",
        },
        {
          title: "Accessible Communication",
          desc: "Welcoming care in Amharic, Afaan Oromoo, and English so nothing is lost in translation.",
        },
      ],
      founderTitle: "Founder & Clinical Leadership",
      founderRole: "Clinic Founder & Dental Surgeon",
      founderBio:
        "Dr. Natinael Emito founded Fenan Dental Clinic at Goro Adebabay in Addis Ababa with a commitment to combining modern dental techniques with approachable, patient-first care.",
      cta: "Book a Dental Assessment",
    },
    am: {
      eyebrow: "ስለ ፌናን የጥርስ ሕክምና ማዕከል",
      title: "በጎሮ አደባባይ ታካሚ-ተኮር የጥርስ ሕክምና።",
      lead: "በዶ/ር ናትናኤል እሚቶ የተመሠረተው ፌናን የጥርስ ሕክምና ማዕከል ግልጽ ውይይት፣ የንጽሕና ጥበቃ እና አክብሮት የተሞላበት ክብካቤን መሠረት አድርጎ ይሰራል።",
      storyTitle: "ታሪካችን እና አቀራረባችን",
      storyP1:
        "ብዙ ሰዎች ግልጽ ያልሆነ የሕክምና መረጃ ወይም ፍርሃት በመፍራት የጥርስ ሕክምናን ያዘገያሉ። በፌናን የጥርስ ክሊኒክ እያንዳንዱን ታካሚ በማዳመጥና በግልጽ በማስረዳት እንጀምራለን።",
      storyP2:
        "ከጥርስ ማጽዳትና ብሬስ እስከ የጥርስ ተከላና የዚርኮኒያ ክራውን ድረስ ከሕክምና በፊት ሙሉ ምርመራና ግልጽ የብር ግምት እናቀርባለን።",
      missionTitle: "ተልዕኳችን",
      missionBody:
        "ታካሚዎች እያንዳንዱን የሕክምና ሂደት በሚገባ ተረድተው በሰላም የሚታከሙበት ጥራት ያለው የጥርስ ሕክምና መስጠት።",
      visionTitle: "ራዕያችን",
      visionBody: "በአዲስ አበባ በሙያዊ ሥነ-ምግባሩና በጥራቱ የሚታመን የጥርስ ሕክምና ማዕከል መሆን።",
      standardsTitle: "የንጽሕናና የሕክምና ደረጃችን",
      standards: [
        "ለእያንዳንዱ ታካሚ ጥብቅ የመሣሪያ ማምከኛ ሥርዓት።",
        "ከሕክምና በፊት የተደራጀ የጥርስ ካርታና የሕክምና ዕቅድ።",
        "በአማርኛ፣ በአፋን ኦሮሞ እና በእንግሊዝኛ ምቹ አገልግሎት።",
        "ግልጽ የኢትዮጵያ ብር (ETB) የዋጋ መረጃ እና የክትትል ቀጠሮ።",
      ],
      values: [
        {
          title: "ታማኝ የሕክምና ምክር",
          desc: "በምርመራ ውጤት ላይ የተመሠረተ ትክክለኛ የሕክምና አማራጭ ብቻ እንሰጣለን።",
        },
        {
          title: "ንጽሕናና ደህንነት",
          desc: "ለእያንዳንዱ ታካሚ ጥብቅ የመሣሪያ ማምከኛ ሥርዓት እንከተላለን።",
        },
        {
          title: "በሶስት ቋንቋ መግባባት",
          desc: "በአማርኛ፣ በአፋን ኦሮሞ እና በእንግሊዝኛ አገልግሎት እንሰጣለን።",
        },
      ],
      founderTitle: "መስራች እና አመራር",
      founderRole: "የክሊኒኩ መስራችና የጥርስ ሕክምና ባለሙያ",
      founderBio:
        "ዶ/ር ናትናኤል እሚቶ ፌናን የጥርስ ሕክምና ማዕከልን በጎሮ አደባባይ የመሠረቱት ታካሚ-ተኮር የጥርስ ክብካቤን ለሁሉም ለማቅረብ ነው።",
      cta: "የጥርስ ምርመራ ቀጠሮ ይያዙ",
    },
    om: {
      eyebrow: "Waa'ee Kilinikii Ilkaanii Fenaan",
      title: "Addabaabaayii Goorootti kunuunsa ilkaanii dhukkubsataa giddu-galeessa godhate.",
      lead: "Dr. Naatinaa'el Immitootiin Finfinneetti kan hundeeffame Kilinikiin Ilkaanii Fenaan marii ifaa, qulqullinaa fi kabaja irratti ijaarame.",
      storyTitle: "Seenaa fi Adeemsa Keenya",
      storyP1:
        "Kilinikii Ilkaanii Fenaan keessatti daawwannaan hundi dhaggeeffachuudhaan jalqaba.",
      storyP2:
        "Qulqulleessuu, braces, ilkaan dhaabuu fi zirkooniyaa hunda yaala dura qorannoo guutuu fi tilmaama gatii ifaa waliin kennina.",
      missionTitle: "Ergama Keenya",
      missionBody:
        "Dhukkubsattoonni adeemsa yaalaa hunda hubatanii tasgabbiidhaan yaalamaniif tajaajila qulqulluu kennuu.",
      visionTitle: "Mul'ata Keenya",
      visionBody: "Finfinnee keessatti kilinikii naamusa ogummaa fi qulqullina isaatiin amanamu ta'uu.",
      standardsTitle: "Sadarkaa Qulqullinaa fi Yaalaa",
      standards: [
        "Qulqulleessa meeshaalee cimaa daawwannaa hundaaf.",
        "Chaartii ilkaanii FDI fi karoora yaalaa yaala duraa.",
        "Tajaajila Afaan Oromoo, Amaariffaa fi Ingiliffaan.",
        "Tilmaama gatii Birrii ifaa fi hordoffii.",
      ],
      values: [
        {
          title: "Gorsa Yaalaa Dhugaa",
          desc: "Yaala qorannoo fi ragaa qaamaa irratti hundaa'e qofa gorsina.",
        },
        {
          title: "Qulqullinaa fi Nageenya",
          desc: "Daawwannaa hundaaf qulqulleessa meeshaalee cimaa hordofna.",
        },
        {
          title: "Afaan Sadiin Tajaajiluu",
          desc: "Afaan Oromoo, Amaariffaa fi Ingiliffaan tajaajilla.",
        },
      ],
      founderTitle: "Hundeessaa fi Hoggansa",
      founderRole: "Hundeessaa Kilinikii fi Ogeessa Yaala Ilkaanii",
      founderBio:
        "Dr. Naatinaa'el Immitoo Addabaabaayii Goorootti kunuunsa ilkaanii ammayyaa kennuuf kilinikicha hundeessan.",
      cta: "Qorannoo Ilkaanii Beellama Qabadhaa",
    },
  }[locale];

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
              {copy.eyebrow}
            </p>
            <h1 className="text-4xl font-bold text-[#0A2540] sm:text-5xl">
              {copy.title}
            </h1>
            <p className="text-base leading-relaxed text-[#475569] sm:text-lg">
              {copy.lead}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-[#E2E8F0] shadow-md">
              <Image
                src="/images/clinic/clinic-exterior-real.jpg"
                alt="Fenan Dental Clinic exterior in Goro Adebabay"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E2E8F0] bg-white py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-bold text-[#0A2540]">{copy.storyTitle}</h2>
            <p className="text-sm leading-relaxed text-[#475569]">{copy.storyP1}</p>
            <p className="text-sm leading-relaxed text-[#475569]">{copy.storyP2}</p>
          </div>
          <div className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-6 space-y-3">
            <h3 className="text-lg font-bold text-[#0A2540]">{copy.standardsTitle}</h3>
            <ul className="space-y-2.5 text-xs text-[#475569]">
              {copy.standards.map((st) => (
                <li key={st} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B63CE]" />
                  <span>{st}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7">
            <h2 className="text-xl font-bold text-[#0A2540]">{copy.missionTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {copy.missionBody}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7">
            <h2 className="text-xl font-bold text-[#0A2540]">{copy.visionTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {copy.visionBody}
            </p>
          </div>
        </div>

        <div className="mx-auto mt-10 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          {copy.values.map((v, i) => {
            const Icon = i === 0 ? ShieldCheck : i === 1 ? Sparkles : HeartHandshake;
            return (
              <div key={v.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <Icon className="h-6 w-6 text-[#0B63CE]" />
                <h3 className="mt-4 text-lg font-bold text-[#0A2540]">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">{v.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3.2] overflow-hidden rounded-3xl border border-[#E2E8F0] shadow-md">
              <Image
                src="/images/clinic/dr-natinael-emito.webp"
                alt="Dr. Natinael Emito at Fenan Dental Clinic"
                fill
                className="object-cover object-top"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
              {copy.founderTitle}
            </p>
            <h2 className="text-3xl font-bold text-[#0A2540]">{CLINIC_INFO.founder}</h2>
            <p className="text-sm font-semibold text-[#D9232E]">{copy.founderRole}</p>
            <p className="text-sm leading-relaxed text-[#475569]">{copy.founderBio}</p>
            <div className="pt-2">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-6 py-3 text-sm font-semibold text-white hover:bg-[#094FA6]"
              >
                {copy.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
