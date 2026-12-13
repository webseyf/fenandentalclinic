"use client";

import React, { useEffect, useState } from "react";
import { Pill, Plus, Printer } from "lucide-react";
import {
  AlertBanner,
  Button,
  EmptyState,
  PageHeader,
  inputClass,
} from "@/components/ui/ClinicUI";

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
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function loadData() {
    const res = await fetch("/api/app/prescriptions");
    if (res.ok) {
      const data = await res.json();
      setPrescriptions(data.prescriptions || []);
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, []);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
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
        throw new Error(data.error || "Only authorized clinicians can issue prescriptions.");
      }
      setMedication("");
      setDosage("");
      setFrequency("");
      setDuration("");
      setInstructions("");
      setAlert({ type: "success", message: "Prescription issued and logged." });
      loadData();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to issue prescription",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prescriptions"
        subtitle="Clinician-issued prescriptions (strictly requires Dentist or Super Admin authorization)."
        actions={
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print View
          </Button>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      <form
        onSubmit={handleIssue}
        className="no-print rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-4 text-xs"
      >
        <h2 className="text-base font-bold text-[#0A2540]">Issue New Prescription</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            required
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className={inputClass}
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
            className={inputClass}
          />
          <input
            type="text"
            required
            placeholder="Dosage (e.g., 500mg)"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            className={inputClass}
          />
          <input
            type="text"
            required
            placeholder="Frequency (e.g., TID / every 8h)"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            className={inputClass}
          />
          <input
            type="text"
            required
            placeholder="Duration (e.g., 5 days)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className={inputClass}
          />
          <input
            type="text"
            placeholder="Instructions (e.g., After meals)"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className={inputClass}
          />
        </div>
        <Button type="submit" loading={saving}>
          <Plus className="h-3.5 w-3.5" /> Issue Prescription
        </Button>
      </form>

      {prescriptions.length === 0 ? (
        <EmptyState
          icon={<Pill className="h-5 w-5" />}
          title="No prescriptions issued yet"
          description="Authorized clinicians can issue patient prescriptions above."
        />
      ) : (
        <div className="space-y-3">
          {prescriptions.map((rx) => (
            <div
              key={rx.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div>
                <p className="font-bold text-[#0A2540]">
                  {rx.medication} — {rx.dosage} ({rx.frequency}, {rx.duration})
                </p>
                <p className="text-[#475569]">
                  Patient: {rx.patient.patientCode} {rx.patient.fullName} · Prescriber:{" "}
                  {rx.prescriber.fullName}
                </p>
                {rx.instructions && <p className="mt-1 text-[#0F172A]">{rx.instructions}</p>}
              </div>
              <span className="font-mono text-[11px] text-[#475569]">
                {new Date(rx.issuedAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
