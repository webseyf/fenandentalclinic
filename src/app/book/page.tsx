"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Calendar, CheckCircle2, Info, Phone, MessageCircle } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_INFO, SERVICES_DATA } from "@/lib/clinic-data";

function BookingFormInner() {
  const searchParams = useSearchParams();
  const initialService = searchParams.get("service") || SERVICES_DATA[0].slug;
  const { t, pick } = useLanguage();

  const [serviceSlug, setServiceSlug] = useState(initialService);
  const [dentistId, setDentistId] = useState("");
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [preferredTime, setPreferredTime] = useState("10:00");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/public/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceSlug,
          dentistId: dentistId || undefined,
          preferredDate,
          preferredTime,
          fullName,
          phone,
          email,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to submit booking request.");
      }
      setSubmittedId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#DDD5C7] bg-[#EFE9DD] px-4 py-1.5 text-xs font-medium text-[#123524]">
          <Calendar className="h-3.5 w-3.5 text-[#B88E3D]" />
          Goro Adebabay · Addis Ababa
        </span>
        <h1 className="mt-4 font-serif text-4xl font-semibold text-[#123524] sm:text-5xl">
          {t.booking.title}
        </h1>
        <p className="mt-3 text-base text-[#55615B]">{t.booking.subtitle}</p>
      </div>

      <div className="mt-8 rounded-2xl border border-[#B88E3D]/50 bg-[#F5ECD8]/60 p-4 text-xs text-[#1E2421] flex items-start gap-3">
        <Info className="h-4 w-4 shrink-0 text-[#B88E3D] mt-0.5" />
        <span>{t.booking.notice}</span>
      </div>

      {submittedId ? (
        <div className="mt-8 rounded-3xl border border-[#1E8E54]/30 bg-white p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#1E8E54]" />
          <h2 className="mt-4 font-serif text-3xl font-semibold text-[#123524]">
            {t.booking.successTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#55615B]">
            {t.booking.successBody}
          </p>
          <p className="mt-3 text-xs font-mono text-[#55615B]">
            Request Reference: {submittedId.slice(-8).toUpperCase()}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href={CLINIC_INFO.phoneTel}
              className="inline-flex items-center gap-2 rounded-full bg-[#123524] px-5 py-2.5 text-sm font-medium text-[#FAF7F2]"
            >
              <Phone className="h-4 w-4 text-[#B88E3D]" />
              {CLINIC_INFO.phoneInternational}
            </a>
            <a
              href={CLINIC_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#1E8E54] px-5 py-2.5 text-sm font-medium text-[#1E8E54]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setSubmittedId(null);
                setMessage("");
              }}
              className="rounded-full border border-[#DDD5C7] px-5 py-2.5 text-sm font-medium text-[#55615B]"
            >
              {t.booking.newRequest}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-6 rounded-3xl border border-[#DDD5C7] bg-white/85 p-6 sm:p-10"
        >
          {error && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                {t.booking.serviceLabel} *
              </label>
              <select
                value={serviceSlug}
                onChange={(e) => setServiceSlug(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
              >
                {SERVICES_DATA.map((svc) => (
                  <option key={svc.slug} value={svc.slug}>
                    {pick(svc.title)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                {t.booking.dentistLabel}
              </label>
              <select
                value={dentistId}
                onChange={(e) => setDentistId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
              >
                <option value="">{t.booking.anyDentist}</option>
                <option value="founder">Dr. Natinael Emito (Founder)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                {t.booking.dateLabel} *
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                {t.booking.timeLabel} *
              </label>
              <select
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
              >
                {["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00"].map(
                  (slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                {t.booking.nameLabel} *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                {t.booking.phoneLabel} *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251 912 819 999"
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#123524]">
              {t.booking.emailLabel}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#123524]">
              {t.booking.messageLabel}
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm focus:border-[#123524] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#123524] px-7 py-3.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#0B2217] disabled:opacity-60"
          >
            {submitting ? t.booking.submitting : t.booking.submit}
          </button>
        </form>
      )}
    </div>
  );
}

export default function BookPage() {
  return (
    <PublicShell>
      <Suspense fallback={<div className="p-16 text-center text-sm">Loading booking form...</div>}>
        <BookingFormInner />
      </Suspense>
    </PublicShell>
  );
}

