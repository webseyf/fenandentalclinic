"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application route error:", error.message);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#D9232E]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0A2540]">Something went wrong</h2>
        <p className="text-xs leading-relaxed text-[#475569]">
          An unexpected error occurred while loading this page. Your clinic data remains safe.
        </p>
        {error.digest && (
          <p className="font-mono text-[11px] text-[#64748B]">Reference: {error.digest}</p>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#094FA6] cursor-pointer transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] px-5 py-2 text-xs font-semibold text-[#0A2540] hover:border-[#0B63CE]"
          >
            <Home className="h-3.5 w-3.5" /> Home
          </Link>
        </div>
      </div>
    </div>
  );
}

