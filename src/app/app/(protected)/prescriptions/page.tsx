"use client";

import React, { useEffect, useState } from "react";
import { Plus, Printer } from "lucide-react";

interface RxRow {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
  issuedAt: string;
  patient: { patientCode: string; fullName: string };
  prescriber: { fullName: string; specialty: string | null };
}

interface PatientOpt {
  id: string;
  patientCode: string;
  fullName: string;
}

export default function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<RxRow[]>([]);
  const [patients, setPatients] = useState<PatientOpt[]>([]);
  const [patientId, setPatientId] = useState("");
  const [medication, setMedication] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [duration, setDuration] = useState("");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    const res = await fetch("/api/app/prescriptions");
    if (res.ok) {
      const data = await res.json();
      setPrescriptions(data.prescriptions || []);
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/app/prescriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId,
        medication,
        dosage,
        frequency,
        duration,
        instructions,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Only authorized clinicians can issue prescriptions.");
      return;
    }
    setMedication("");
    setDosage("");
    setFrequency("");
    setDuration("");
    setInstructions("");
    loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123524]">Prescriptions</h1>
          <p className="text-xs text-[#55615B]">
            Clinician-issued prescriptions (strictly requires Dentist/Super Admin authorization).
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 rounded-full border border-[#DDD5C7] bg-white px-4 py-2 text-xs font-medium text-[#123524]"
        >
          <Printer className="h-3.5 w-3.5" /> Print View
        </button>
      </div>

      <form
        onSubmit={handleIssue}
        className="no-print rounded-2xl border border-[#DDD5C7] bg-white p-5 space-y-4"
      >
        <h2 className="font-serif text-xl font-semibold text-[#123524]">
          Issue New Prescription
        </h2>
        {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-xs text-red-700">{error}</p>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            required
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          >
            <option value="">Select Patient...</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.patientCode} — {p.fullName}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Medication (Clinician-specified)"
            value={medication}
            onChange={(e) => setMedication(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Dosage (e.g., 500mg)"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Frequency (e.g., TID / every 8h)"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Duration (e.g., 5 days)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Instructions (e.g., After meals)"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5 text-[#B88E3D]" /> Issue Prescription
        </button>
      </form>

      <div className="space-y-3">
        {prescriptions.length === 0 ? (
          <p className="rounded-2xl border border-[#E2E6E4] bg-white p-6 text-center text-xs text-[#55615B]">
            No prescriptions issued yet.
          </p>
        ) : (
          prescriptions.map((rx) => (
            <div
              key={rx.id}
              className="rounded-2xl border border-[#E2E6E4] bg-white p-5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div>
                <p className="font-semibold text-[#123524]">
                  {rx.medication} — {rx.dosage} ({rx.frequency}, {rx.duration})
                </p>
                <p className="text-[#55615B]">
                  Patient: {rx.patient.patientCode} {rx.patient.fullName} · Prescriber:{" "}
                  {rx.prescriber.fullName}
                </p>
                {rx.instructions && <p className="mt-1 text-[#1E2421]">{rx.instructions}</p>}
              </div>
              <span className="font-mono text-[11px] text-[#55615B]">
                {new Date(rx.issuedAt).toLocaleDateString()}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

