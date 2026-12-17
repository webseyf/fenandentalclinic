"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Search } from "lucide-react";

interface PatientSummary {
  id: string;
  patientCode: string;
  fullName: string;
  phone: string;
}

export function OdontogramPatientSearch({ patients }: { patients: PatientSummary[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    );
  }, [patients, query]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3">
        <Search className="h-4 w-4 text-[#475569]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search patient by name, phone number, or ID (e.g., FEN-1001)..."
          className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center text-sm text-[#475569]">
          No patients match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Link
              key={p.id}
              href={`/app/patients/${p.id}`}
              className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#0B63CE] hover:shadow-sm"
            >
              <div>
                <p className="font-mono text-xs font-bold text-[#0B63CE]">{p.patientCode}</p>
                <p className="mt-1 text-base font-bold text-[#0A2540]">{p.fullName}</p>
                <p className="text-sm text-[#475569]">{p.phone}</p>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-[#0B63CE]">
                <Activity className="h-4 w-4" />
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

