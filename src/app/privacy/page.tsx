"use client";

import React from "react";
import { PublicShell } from "@/components/public/PublicShell";
import { CLINIC_INFO } from "@/lib/clinic-data";

export default function PrivacyPage() {
  return (
    <PublicShell>
      <section className="border-b border-[#DDD5C7] bg-[#FAF7F2] py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B88E3D]">
            Data Protection & Privacy
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#123524]">
            Patient Privacy & Personal Data Protection Policy
          </h1>
          <p className="text-sm leading-relaxed text-[#55615B]">
            Fenan Dental Clinic respects patient confidentiality and handles personal and health
            information in alignment with Ethiopia&apos;s Personal Data Protection Proclamation No.
            1321/2024.
          </p>

          <div className="space-y-4 text-sm leading-relaxed text-[#55615B]">
            <h2 className="font-serif text-2xl font-semibold text-[#123524]">
              1. Information Collected via the Public Website
            </h2>
            <p>
              When you submit an appointment request or contact inquiry, we collect your name, phone
              number, optional email address, preferred service, and any message you voluntarily
              provide solely to coordinate your dental consultation.
            </p>

            <h2 className="font-serif text-2xl font-semibold text-[#123524]">
              2. Protection of Sensitive Health Records
            </h2>
            <p>
              Clinical examination notes, dental charts (odontograms), radiographs, prescriptions,
              and billing records are stored exclusively within our access-controlled clinic
              management platform. Patient records are never exposed in public URLs, search
              indexes, or unauthenticated endpoints.
            </p>

            <h2 className="font-serif text-2xl font-semibold text-[#123524]">
              3. Patient Rights & Contact
            </h2>
            <p>
              You may request access to, correction of, or clarification regarding your personal
              information by contacting Fenan Dental Clinic at {CLINIC_INFO.email} or{" "}
              {CLINIC_INFO.phoneInternational}.
            </p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

