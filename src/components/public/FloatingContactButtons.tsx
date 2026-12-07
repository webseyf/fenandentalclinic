"use client";

import React from "react";
import { PhoneCall } from "lucide-react";
import { CLINIC_INFO } from "@/lib/clinic-data";

export function FloatingContactButtons() {
  return (
    <>
      {/* Bottom-Left: WhatsApp */}
      <a
        href={CLINIC_INFO.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Fenan Dental Clinic on WhatsApp"
        className="no-print fixed bottom-5 left-5 z-50 inline-flex h-12 items-center gap-2.5 rounded-full bg-[#25D366] px-4 text-white shadow-lg shadow-[#25D366]/25 ring-2 ring-white transition-all hover:-translate-y-0.5 hover:bg-[#1FB858] focus:outline-none focus:ring-4 focus:ring-[#25D366]/40"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-5 w-5 shrink-0"
          aria-hidden="true"
        >
          <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.328-5.141-4.531-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.531c.281-.313.609-.391.813-.391.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.531-.156.188-.328.406-.469.547-.156.156-.313.328-.141.641.172.313.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.438 1.5.313.156.484.125.672-.078.188-.203.781-.906.984-1.219.203-.313.406-.266.688-.156.281.109 1.797.844 2.109 1s.516.234.594.359c.078.125.078.734-.172 1.438z" />
        </svg>
        <span className="hidden sm:inline text-xs font-semibold tracking-wide">
          WhatsApp
        </span>
      </a>

      {/* Bottom-Right: Direct Phone Call */}
      <a
        href={CLINIC_INFO.phoneTel}
        aria-label="Call Fenan Dental Clinic at +251 912 819 999"
        className="no-print fixed bottom-5 right-5 z-50 inline-flex h-12 items-center gap-2.5 rounded-full bg-[#0B63CE] px-4 text-white shadow-lg shadow-[#0B63CE]/30 ring-2 ring-white transition-all hover:-translate-y-0.5 hover:bg-[#094FA6] focus:outline-none focus:ring-4 focus:ring-[#0B63CE]/40"
      >
        <PhoneCall className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline font-mono text-xs font-semibold">
          {CLINIC_INFO.phoneDisplay}
        </span>
      </a>
    </>
  );
}
