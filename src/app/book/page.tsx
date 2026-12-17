"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  MessageCircle,
  Phone,
  Printer,
  Search,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { useLanguage } from "@/lib/i18n/context";
import { CLINIC_INFO } from "@/lib/clinic-data";

interface BookingServiceOpt {
  id: string;
  slug: string;
  nameEn: string;
  nameAm: string;
  nameOm: string;
  category: string;
  defaultDurationMin: number;
  eligibleDentistIds: string[];
}

interface BookingDentistOpt {
  id: string;
  fullName: string;
  title: string | null;
  specialty: string | null;
  serviceIds: string[];
}

interface SlotOption {
  time: string;
  available: boolean;
}

function isoDateOffset(daysAhead: number) {
  const d = new Date(Date.now() + daysAhead * 86400000);
  return d.toISOString().slice(0, 10);
}

function BookingFormInner() {
  const searchParams = useSearchParams();
  const initialService = searchParams.get("service") || "";
  const { locale, t } = useLanguage();

  const [mode, setMode] = useState<"book" | "status">("book");
  const [services, setServices] = useState<BookingServiceOpt[]>([]);
  const [dentists, setDentists] = useState<BookingDentistOpt[]>([]);
  const [onlineEnabled, setOnlineEnabled] = useState(true);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const [serviceSlug, setServiceSlug] = useState(initialService);
  const [dentistId, setDentistId] = useState("");
  const [preferredDate, setPreferredDate] = useState(() => isoDateOffset(1));
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotsClosedReason, setSlotsClosedReason] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [preferredTime, setPreferredTime] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<{
    bookingRef: string;
    status: string;
    serviceName: string;
    scheduledStart: string;
  } | null>(null);

  // Status lookup
  const [lookupRef, setLookupRef] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    bookingRef: string;
    serviceName: string;
    scheduledStart: string;
    status: string;
    dentistName: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/public/booking-options")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const svcList: BookingServiceOpt[] = d.services || [];
        setServices(svcList);
        setDentists(d.dentists || []);
        setOnlineEnabled(d.settings?.onlineBookingEnabled ?? true);
        setAnnouncement(d.settings?.publicAnnouncement || null);
        if (!initialService && svcList.length > 0) {
          setServiceSlug(svcList[0].slug);
        }
      })
      .catch(() => {});
  }, [initialService]);

  useEffect(() => {
    if (!preferredDate || !serviceSlug) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoadingSlots(true);
      setSlotsClosedReason("");
    });
    const params = new URLSearchParams({ date: preferredDate, serviceSlug });
    if (dentistId) params.set("dentistId", dentistId);
    fetch(`/api/public/availability?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.closed) {
          setSlots([]);
          setSlotsClosedReason(d.reason || "No slots available on this date.");
          setPreferredTime("");
        } else {
          const list: SlotOption[] = d.slots || [];
          setSlots(list);
          const firstAvail = list.find((s) => s.available);
          setPreferredTime(firstAvail ? firstAvail.time : "");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [preferredDate, serviceSlug, dentistId]);

  const currentService = services.find((s) => s.slug === serviceSlug);
  const eligibleDentists =
    currentService && currentService.eligibleDentistIds.length > 0
      ? dentists.filter((d) => currentService.eligibleDentistIds.includes(d.id))
      : dentists;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!preferredTime) {
      setError("Please select an available time slot.");
      return;
    }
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
      setConfirmation({
        bookingRef: data.bookingRef,
        status: data.status,
        serviceName: data.serviceName,
        scheduledStart: data.scheduledStart,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError("");
    setLookupResult(null);
    const res = await fetch(
      `/api/public/appointments?ref=${encodeURIComponent(lookupRef)}&phone=${encodeURIComponent(
        lookupPhone
      )}`
    );
    const data = await res.json();
    if (!res.ok) {
      setLookupError(data.error || "Booking not found.");
      return;
    }
    setLookupResult(data.booking);
  }

  const getServiceLabel = (s: BookingServiceOpt) =>
    locale === "am" ? s.nameAm : locale === "om" ? s.nameOm : s.nameEn;

  const quickDates = [
    { label: "Tomorrow", date: isoDateOffset(1) },
    { label: "In 2 Days", date: isoDateOffset(2) },
    { label: "In 3 Days", date: isoDateOffset(3) },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="text-center no-print">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#DBEAFE] bg-[#EAF2FD] px-4 py-1.5 text-sm font-semibold text-[#0B63CE]">
          <Calendar className="h-4 w-4" />
          Quick Online Booking · Addis Ababa
        </span>
        <h1 className="mt-4 text-3xl font-bold text-[#0A2540] sm:text-5xl">
          {t.booking.title}
        </h1>
        <p className="mt-3 text-base text-[#475569]">
          Book in 3 quick steps — just pick your visit, time, and phone number.
        </p>
      </div>

      {announcement && (
        <div className="no-print mt-6 rounded-2xl border border-blue-200 bg-[#EAF2FD] p-4 text-sm text-[#0A2540] flex items-start gap-3">
          <Info className="h-4 w-4 shrink-0 text-[#0B63CE] mt-0.5" />
          <span>{announcement}</span>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="no-print mt-7 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => setMode("book")}
          className={`rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
            mode === "book"
              ? "bg-[#0B63CE] text-white shadow-sm"
              : "bg-white border border-[#CBD5E1] text-[#475569]"
          }`}
        >
          Book Appointment
        </button>
        <button
          type="button"
          onClick={() => setMode("status")}
          className={`inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
            mode === "status"
              ? "bg-[#0B63CE] text-white shadow-sm"
              : "bg-white border border-[#CBD5E1] text-[#475569]"
          }`}
        >
          <Search className="h-4 w-4" /> Check My Booking
        </button>
      </div>

      {mode === "status" ? (
        <div className="mt-8 rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-xl font-bold text-[#0A2540]">Check Your Appointment Status</h2>
          <form onSubmit={handleStatusLookup} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Booking Ref (BK-...)"
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-3 text-sm font-mono uppercase focus:border-[#0B63CE] focus:outline-none"
            />
            <input
              type="tel"
              required
              placeholder="Your Phone Number"
              value={lookupPhone}
              onChange={(e) => setLookupPhone(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-3 text-sm focus:border-[#0B63CE] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#0B63CE] px-6 py-3 text-sm font-semibold text-white hover:bg-[#094FA6] cursor-pointer"
            >
              Check Status
            </button>
          </form>
          {lookupError && <p className="text-sm text-[#D9232E]">{lookupError}</p>}
          {lookupResult && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 text-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-bold text-[#0B63CE]">
                  {lookupResult.bookingRef}
                </span>
                <span className="rounded-full bg-white border border-[#CBD5E1] px-3 py-1 text-xs font-bold text-[#0A2540]">
                  {lookupResult.status.replace(/_/g, " ")}
                </span>
              </div>
              <p className="font-semibold text-[#0A2540]">{lookupResult.serviceName}</p>
              <p className="text-[#475569]">
                Date & Time: {new Date(lookupResult.scheduledStart).toLocaleString()} · Dentist:{" "}
                {lookupResult.dentistName}
              </p>
            </div>
          )}
        </div>
      ) : !onlineEnabled ? (
        <div className="mt-8 rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center text-base text-[#475569]">
          Online booking is temporarily paused. Please call {CLINIC_INFO.phoneInternational} to
          schedule your visit.
        </div>
      ) : confirmation ? (
        <div className="mt-8 rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-5">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h2 className="text-2xl font-bold text-[#0A2540]">{t.booking.successTitle}</h2>
          <p className="text-base leading-relaxed text-[#475569]">{t.booking.successBody}</p>
          <div className="mx-auto max-w-md rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 text-sm space-y-1.5">
            <p>
              Booking Reference:{" "}
              <strong className="font-mono text-base text-[#0B63CE]">
                {confirmation.bookingRef}
              </strong>
            </p>
            <p>
              Status: <strong>{confirmation.status.replace(/_/g, " ")}</strong>
            </p>
            <p className="font-medium text-[#0A2540]">{confirmation.serviceName}</p>
            <p className="text-[#475569]">
              {new Date(confirmation.scheduledStart).toLocaleString()}
            </p>
          </div>
          <div className="no-print pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2540] hover:border-[#0B63CE] cursor-pointer"
            >
              <Printer className="h-4 w-4 text-[#0B63CE]" /> Print Confirmation
            </button>
            <a
              href={CLINIC_INFO.phoneTel}
              className="inline-flex items-center gap-2 rounded-full bg-[#0A2540] px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Phone className="h-4 w-4 text-blue-300" />
              {CLINIC_INFO.phoneInternational}
            </a>
            <a
              href={CLINIC_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-600 px-5 py-2.5 text-sm font-semibold text-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setMessage("");
              }}
              className="rounded-full border border-[#CBD5E1] px-5 py-2.5 text-sm font-semibold text-[#475569] cursor-pointer"
            >
              {t.booking.newRequest}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-7 rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-9 shadow-sm"
        >
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Step 1: Service & Date */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B63CE] text-xs font-bold text-white">
                1
              </span>
              <h2 className="text-lg font-bold text-[#0A2540]">Choose Treatment & Date</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-[#0A2540] mb-1.5">
                  {t.booking.serviceLabel} *
                </label>
                <select
                  required
                  value={serviceSlug}
                  onChange={(e) => {
                    setServiceSlug(e.target.value);
                    setDentistId("");
                  }}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-3 text-sm text-[#0F172A] focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                >
                  {services.map((svc) => (
                    <option key={svc.slug} value={svc.slug}>
                      {getServiceLabel(svc)} (~{svc.defaultDurationMin} min)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A2540] mb-1.5">
                  {t.booking.dateLabel} *
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-3 text-sm text-[#0F172A] focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickDates.map((qd) => (
                    <button
                      key={qd.date}
                      type="button"
                      onClick={() => setPreferredDate(qd.date)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                        preferredDate === qd.date
                          ? "bg-[#EAF2FD] text-[#0B63CE] border border-[#0B63CE]"
                          : "bg-[#F7F9FC] text-[#475569] border border-[#E2E8F0] hover:border-[#0B63CE]"
                      }`}
                    >
                      {qd.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Time & Optional Dentist */}
          <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B63CE] text-xs font-bold text-white">
                  2
                </span>
                <h2 className="text-lg font-bold text-[#0A2540]">Pick Available Time</h2>
              </div>
              <select
                value={dentistId}
                onChange={(e) => setDentistId(e.target.value)}
                aria-label="Preferred Dentist"
                className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2 text-xs font-semibold text-[#0A2540] focus:border-[#0B63CE] focus:outline-none"
              >
                <option value="">Dentist: Any Available (Fastest)</option>
                {eligibleDentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                    {d.specialty ? ` — ${d.specialty}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {loadingSlots ? (
              <p className="text-sm text-[#475569]">Checking available times...</p>
            ) : slotsClosedReason ? (
              <p className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
                {slotsClosedReason}
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setPreferredTime(slot.time)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-mono text-sm font-semibold transition-colors ${
                      !slot.available
                        ? "border-slate-200 bg-slate-100 text-slate-400 line-through cursor-not-allowed"
                        : preferredTime === slot.time
                        ? "border-[#0B63CE] bg-[#0B63CE] text-white shadow-sm cursor-pointer"
                        : "border-[#CBD5E1] bg-[#F7F9FC] text-[#0A2540] hover:border-[#0B63CE] cursor-pointer"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" /> {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Name & Phone */}
          <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B63CE] text-xs font-bold text-white">
                3
              </span>
              <h2 className="text-lg font-bold text-[#0A2540]">Your Name & Phone</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-[#0A2540] mb-1.5">
                  {t.booking.nameLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-3 text-base focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A2540] mb-1.5">
                  {t.booking.phoneLabel} *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 9XX XXX XXX"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-3 text-base focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowOptional((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B63CE] hover:underline cursor-pointer"
              >
                {showOptional ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                Add email or visit note (optional)
              </button>
              {showOptional && (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-semibold text-[#0A2540] mb-1.5">
                      {t.booking.emailLabel}
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#0A2540] mb-1.5">
                      {t.booking.messageLabel}
                    </label>
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Pain, swelling, or special request"
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !preferredTime}
            className="w-full rounded-full bg-[#0B63CE] px-7 py-4 text-base font-semibold text-white transition-colors hover:bg-[#094FA6] disabled:opacity-60 cursor-pointer shadow-sm"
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
      <Suspense fallback={<div className="p-16 text-center text-base">Loading booking form...</div>}>
        <BookingFormInner />
      </Suspense>
    </PublicShell>
  );
}
