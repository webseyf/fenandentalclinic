"use client";

import React, { useState } from "react";
import { MapPin, Phone, Mail, Clock, CheckCircle2, Send } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_INFO } from "@/lib/clinic-data";

export default function ContactPage() {
  const { t, pick, locale } = useLanguage();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to send message");
      }
      setStatus("sent");
      setName("");
      setPhone("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Error sending message");
    }
  }

  const formLabels = {
    en: {
      formTitle: "Send Us a Message",
      name: "Full Name *",
      phone: "Phone Number *",
      email: "Email (Optional)",
      subject: "Subject (Optional)",
      message: "Your Message *",
      send: "Send Message",
      sending: "Sending...",
      sent: "Thank you! Your message has been received by our reception team.",
    },
    am: {
      formTitle: "መልዕክት ይላኩልን",
      name: "ሙሉ ስም *",
      phone: "ስልክ ቁጥር *",
      email: "ኢሜይል (አማራጭ)",
      subject: "ርዕስ (አማራጭ)",
      message: "መልዕክትዎ *",
      send: "መልዕክት ይላኩ",
      sending: "በመላክ ላይ...",
      sent: "እናመሰግናለን! መልዕክትዎ ለእንግዳ መቀበያ ክፍላችን ደርሷል።",
    },
    om: {
      formTitle: "Ergaa Nuuf Ergaa",
      name: "Maqaa Guutuu *",
      phone: "Lakkoofsa Bilbilaa *",
      email: "Imeelii (Dirqama Miti)",
      subject: "Mata Duree (Dirqama Miti)",
      message: "Ergaa Keessan *",
      send: "Ergaa Ergaa",
      sending: "Ergamaa jira...",
      sent: "Galatoomaa! Ergaan keessan nu gaheera.",
    },
  }[locale];

  return (
    <PublicShell>
      <section className="border-b border-[#E2E8F0] bg-[#F7F9FC] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#0B63CE]">
            {t.contactSection.eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold text-[#0A2540] sm:text-5xl">
            {t.contactSection.title}
          </h1>

          <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left Info & Map */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 text-sm shadow-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                  <div>
                    <p className="font-semibold text-[#0A2540]">{t.contactSection.addressLabel}</p>
                    <p className="text-[#475569]">{pick(CLINIC_INFO.address)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                  <div>
                    <p className="font-semibold text-[#0A2540]">{t.contactSection.phoneLabel}</p>
                    <a href={CLINIC_INFO.phoneTel} className="text-[#475569] hover:text-[#0B63CE]">
                      {CLINIC_INFO.phoneInternational} ({CLINIC_INFO.phoneDisplay})
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                  <div>
                    <p className="font-semibold text-[#0A2540]">{t.contactSection.emailLabel}</p>
                    <a href={`mailto:${CLINIC_INFO.email}`} className="text-[#475569] hover:text-[#0B63CE]">
                      {CLINIC_INFO.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 text-[#0B63CE]" />
                  <div>
                    <p className="font-semibold text-[#0A2540]">{t.contactSection.hoursLabel}</p>
                    <p className="text-[#475569]">{pick(CLINIC_INFO.hours)}</p>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E2E8F0]">
                <iframe
                  title="Fenan Dental Clinic — Goro Adebabay"
                  src={CLINIC_INFO.mapsEmbedUrl}
                  className="h-72 w-full border-0"
                  loading="lazy"
                />
              </div>
              <a
                href={CLINIC_INFO.mapsShortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B63CE] hover:underline"
              >
                Open Exact Pin in Google Maps
              </a>
            </div>

            {/* Right Contact Form */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 sm:p-10 shadow-sm">
                <h2 className="text-2xl font-bold text-[#0A2540]">
                  {formLabels.formTitle}
                </h2>

                {status === "sent" ? (
                  <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-[#0A2540] flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    <span>{formLabels.sent}</span>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                    {status === "error" && (
                      <p className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
                        {errorMsg}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-[#0A2540]">
                          {formLabels.name}
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#0A2540]">
                          {formLabels.phone}
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+251 912 819 999"
                          className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-[#0A2540]">
                          {formLabels.email}
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#0A2540]">
                          {formLabels.subject}
                        </label>
                        <input
                          type="text"
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0A2540]">
                        {formLabels.message}
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0B63CE] px-7 py-3 text-sm font-semibold text-white hover:bg-[#094FA6] disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                      {status === "sending" ? formLabels.sending : formLabels.send}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

