"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquareHeart, Star } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { CLINIC_INFO } from "@/lib/clinic-data";

interface ServiceOpt {
  slug: string;
  nameEn: string;
}

export default function PublicFeedbackPage() {
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [message, setMessage] = useState("");
  const [patientName, setPatientName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [serviceSlug, setServiceSlug] = useState("");
  const [visitReference, setVisitReference] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/public/feedback")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setEnabled(d.feedbackEnabled ?? true);
          setServices(d.services || []);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/public/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          message,
          patientName,
          contactPhone,
          contactEmail,
          serviceSlug,
          visitReference,
          honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit feedback.");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicShell>
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#DBEAFE] bg-[#EAF2FD] px-4 py-1.5 text-xs font-semibold text-[#0B63CE]">
            <MessageSquareHeart className="h-3.5 w-3.5" />
            {CLINIC_INFO.name} · Patient Experience
          </span>
          <h1 className="text-3xl font-bold text-[#0A2540] sm:text-4xl">
            Share Your Clinic Feedback
          </h1>
          <p className="text-sm text-[#475569]">
            No account needed. Your honest feedback helps Dr. Natinael Emito and our care team
            continually improve patient comfort and clinical quality.
          </p>
        </div>

        {!enabled ? (
          <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">
            Online feedback submissions are temporarily closed. Please call us at{" "}
            {CLINIC_INFO.phoneInternational}.
          </div>
        ) : submitted ? (
          <div className="mt-8 rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="text-2xl font-bold text-[#0A2540]">Thank You for Your Feedback!</h2>
            <p className="text-sm text-[#475569]">
              Your submission has been received by our clinic team. Testimonials are reviewed
              before any public display, and private contact details are never shared publicly.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                href="/"
                className="rounded-full bg-[#0B63CE] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#094FA6]"
              >
                Return to Homepage
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage("");
                  setRating(5);
                }}
                className="rounded-full border border-[#CBD5E1] px-5 py-2.5 text-xs font-semibold text-[#0A2540] cursor-pointer"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5 rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm"
          >
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Honeypot anti-spam field */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div>
              <label className="block text-xs font-bold text-[#0A2540] mb-2">
                Overall Experience Rating *
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-semibold text-[#475569]">
                  {rating} / 5 Stars
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A2540] mb-1">
                Your Feedback *
              </label>
              <textarea
                rows={4}
                required
                minLength={8}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your visit, communication, cleanliness, or treatment..."
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-sm focus:border-[#0B63CE] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-1">
                  Service Received (Optional)
                </label>
                <select
                  value={serviceSlug}
                  onChange={(e) => setServiceSlug(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
                >
                  <option value="">General Visit / Not Specified</option>
                  {services.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-1">
                  Booking / Visit Reference (Optional)
                </label>
                <input
                  type="text"
                  value={visitReference}
                  onChange={(e) => setVisitReference(e.target.value)}
                  placeholder="e.g., BK-A1B2C3"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-1">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Leave blank for anonymous"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-1">
                  Phone (Private, Optional)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Only for clinic follow-up"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-1">
                  Email (Private, Optional)
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2.5 text-sm focus:border-[#0B63CE] focus:outline-none"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#64748B]">
              Privacy note: Phone and email are kept strictly confidential for internal clinic
              follow-up and are never published.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#0B63CE] px-6 py-3 text-sm font-semibold text-white hover:bg-[#094FA6] disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? "Submitting Feedback..." : "Submit Feedback"}
            </button>
          </form>
        )}
      </div>
    </PublicShell>
  );
}

