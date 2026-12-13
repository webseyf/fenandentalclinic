"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F9FC] text-[#0F172A] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-bold text-[#0A2540]">
            Fenan Dental Clinic — Recovery Mode
          </h1>
          <p className="text-xs text-[#475569]">
            A critical rendering error occurred. Please retry or contact your system administrator.
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#0B63CE] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#094FA6] cursor-pointer"
          >
            Reload Workspace
          </button>
        </div>
      </body>
    </html>
  );
}

