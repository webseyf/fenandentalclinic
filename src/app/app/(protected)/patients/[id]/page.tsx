"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, Lock, Plus, FileCheck2, GitBranch } from "lucide-react";
import { OdontogramChart, type ToothRecordItem } from "@/components/app/OdontogramChart";

interface PatientDetail {
  id: string;
  patientCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  address: string | null;
  medicalHistory: string | null;
  allergies: string | null;
  currentMedications: string | null;
  medicalAlerts: string | null;
  dentalHistory: string | null;
  toothRecords: ToothRecordItem[];
  visits: {
    id: string;
    visitDate: string;
    chiefComplaint: string | null;
    diagnosis: string | null;
    treatmentPerformed: string | null;
    clinicalNotes: string | null;
    status: string;
    amendmentOfId: string | null;
    amendmentReason: string | null;
    dentist: { fullName: string };
  }[];
  perioEntries: {
    id: string;
    fdiNumber: number;
    probingDepths: string;
    bleedingOnProbing: boolean;
    mobility: number;
    furcation: string | null;
    recordedAt: string;
  }[];
  treatmentPlans: {
    id: string;
    title: string;
    procedureName: string;
    estimatedCostEtb: number;
    status: string;
  }[];
  invoices: {
    id: string;
    invoiceNumber: string;
    totalEtb: number;
    paidEtb: number;
    balanceEtb: number;
    status: string;
  }[];
}

export default function PatientDetailPage() {
  const params = useParams<{ id: string }>();
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [tab, setTab] = useState<"odontogram" | "clinical" | "periodontal" | "overview">(
    "odontogram"
  );

  // Clinical visit form
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [clinicalExamination, setClinicalExamination] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [treatmentPerformed, setTreatmentPerformed] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [followUpInstructions, setFollowUpInstructions] = useState("");
  const [amendmentOfId, setAmendmentOfId] = useState<string | null>(null);
  const [amendmentReason, setAmendmentReason] = useState("");

  // Periodontal form
  const [perioFdi, setPerioFdi] = useState(16);
  const [probingDepths, setProbingDepths] = useState("3,2,3 / 3,2,3");
  const [bop, setBop] = useState(false);
  const [mobility, setMobility] = useState(0);

  const loadPatient = useCallback(async () => {
    const res = await fetch(`/api/app/patients/${params.id}`);
    if (res.ok) {
      const data = await res.json();
      setPatient(data.patient);
    }
  }, [params.id]);

  useEffect(() => {
    loadPatient();
  }, [loadPatient]);

  async function saveClinicalVisit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: params.id,
        chiefComplaint,
        clinicalExamination,
        diagnosis,
        treatmentPerformed,
        clinicalNotes,
        followUpInstructions,
        amendmentOfId,
        amendmentReason: amendmentOfId ? amendmentReason : undefined,
      }),
    });
    if (res.ok) {
      setChiefComplaint("");
      setClinicalExamination("");
      setDiagnosis("");
      setTreatmentPerformed("");
      setClinicalNotes("");
      setFollowUpInstructions("");
      setAmendmentOfId(null);
      setAmendmentReason("");
      loadPatient();
    }
  }

  async function finalizeVisit(visitId: string) {
    await fetch("/api/app/visits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: visitId, finalize: true }),
    });
    loadPatient();
  }

  async function savePerio(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/periodontal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: params.id,
        fdiNumber: perioFdi,
        probingDepths,
        bleedingOnProbing: bop,
        mobility,
      }),
    });
    if (res.ok) {
      loadPatient();
    }
  }

  if (!patient) {
    return <p className="p-8 text-xs text-[#475569]">Loading patient record...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/app/patients"
            className="inline-flex items-center gap-1 text-xs text-[#475569] hover:text-[#0A2540]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Patients
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-3xl font-bold text-[#0A2540]">{patient.fullName}</h1>
            <span className="rounded-full bg-[#EAF2FD] px-3 py-0.5 font-mono text-xs font-semibold text-[#0B63CE]">
              {patient.patientCode}
            </span>
          </div>
          <p className="text-xs text-[#475569]">
            {patient.phone} · {patient.gender || "—"} · DOB: {patient.dateOfBirth || "—"} ·{" "}
            {patient.address || "Addis Ababa"}
          </p>
        </div>
      </div>

      {/* Medical Alert Banner */}
      {(patient.medicalAlerts || patient.allergies) && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-900 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <div>
            <p className="font-semibold">Clinical Medical Alert / Allergy</p>
            <p>
              {patient.medicalAlerts} {patient.allergies ? `· Allergies: ${patient.allergies}` : ""}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "odontogram", label: "Interactive Odontogram (FDI)" },
          { key: "clinical", label: "Clinical Examination & Notes" },
          { key: "periodontal", label: "Periodontal Chart" },
          { key: "overview", label: "History, Plans & Billing" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              tab === t.key
                ? "bg-[#0B63CE] text-white"
                : "bg-white border border-[#E2E8F0] text-[#475569]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "odontogram" && (
        <OdontogramChart
          patientId={patient.id}
          records={patient.toothRecords}
          onRecordAdded={loadPatient}
        />
      )}

      {tab === "clinical" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={saveClinicalVisit}
            className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0A2540]">
                {amendmentOfId ? "Create Formal Amendment" : "New Clinical Visit Note (Draft)"}
              </h2>
              {amendmentOfId && (
                <button
                  type="button"
                  onClick={() => setAmendmentOfId(null)}
                  className="text-xs text-[#0B63CE] underline"
                >
                  Cancel Amendment
                </button>
              )}
            </div>
            {amendmentOfId && (
              <input
                type="text"
                required
                placeholder="Reason for amendment (required for audit trail)"
                value={amendmentReason}
                onChange={(e) => setAmendmentReason(e.target.value)}
                className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs"
              />
            )}
            <input
              type="text"
              placeholder="Chief Complaint"
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Clinical Examination Findings"
              value={clinicalExamination}
              onChange={(e) => setClinicalExamination(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Diagnosis (Clinician-entered)"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Treatment Performed"
              value={treatmentPerformed}
              onChange={(e) => setTreatmentPerformed(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Clinical Notes & Follow-up Instructions"
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              {amendmentOfId ? "Save Amendment Draft" : "Save Visit Draft"}
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0A2540]">
              Visit History ({patient.visits.length})
            </h2>
            {patient.visits.length === 0 ? (
              <p className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-xs text-[#475569]">
                No clinical visits recorded yet.
              </p>
            ) : (
              patient.visits.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0A2540]">
                      {new Date(v.visitDate).toLocaleDateString()} · {v.dentist.fullName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        v.status === "FINALIZED"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {v.status === "FINALIZED" && <Lock className="h-2.5 w-2.5" />}
                      {v.status}
                    </span>
                  </div>
                  {v.amendmentOfId && (
                    <p className="text-[11px] font-medium text-amber-800">
                      Amendment: {v.amendmentReason || "Follow-up correction"}
                    </p>
                  )}
                  {v.chiefComplaint && <p>CC: {v.chiefComplaint}</p>}
                  {v.diagnosis && <p>Dx: {v.diagnosis}</p>}
                  {v.treatmentPerformed && <p>Tx: {v.treatmentPerformed}</p>}
                  {v.clinicalNotes && <p className="text-[#475569]">{v.clinicalNotes}</p>}
                  <div className="pt-1 flex gap-2">
                    {v.status === "DRAFT" ? (
                      <button
                        type="button"
                        onClick={() => finalizeVisit(v.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0A2540] px-3 py-1 text-[11px] text-white"
                      >
                        <FileCheck2 className="h-3 w-3" /> Finalize & Sign Record
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAmendmentOfId(v.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 py-1 text-[11px] text-[#0A2540]"
                      >
                        <GitBranch className="h-3 w-3" /> Add Amendment
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "periodontal" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={savePerio}
            className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3"
          >
            <h2 className="text-lg font-bold text-[#0A2540]">
              Record Periodontal Measurement
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0A2540]">FDI Tooth</label>
                <input
                  type="number"
                  value={perioFdi}
                  onChange={(e) => setPerioFdi(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0A2540]">Mobility (0-3)</label>
                <input
                  type="number"
                  min={0}
                  max={3}
                  value={mobility}
                  onChange={(e) => setMobility(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0A2540]">
                6-Point Probing Depths (mm)
              </label>
              <input
                type="text"
                value={probingDepths}
                onChange={(e) => setProbingDepths(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={bop}
                onChange={(e) => setBop(e.target.checked)}
              />
              Bleeding on Probing (BOP)
            </label>
            <button
              type="submit"
              className="rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
            >
              Save Perio Entry
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="text-lg font-bold text-[#0A2540]">
              Recorded Periodontal Findings
            </h2>
            {patient.perioEntries.length === 0 ? (
              <p className="mt-3 text-xs text-[#475569]">No periodontal measurements recorded.</p>
            ) : (
              <div className="mt-3 divide-y divide-[#F1F5F9] text-xs">
                {patient.perioEntries.map((pe) => (
                  <div key={pe.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <span className="font-semibold text-[#0A2540]">Tooth #{pe.fdiNumber}</span> ·
                      PD: <span className="font-mono">{pe.probingDepths}</span> · Mobility:{" "}
                      {pe.mobility}
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        pe.bleedingOnProbing
                          ? "bg-red-50 text-red-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {pe.bleedingOnProbing ? "BOP +" : "BOP -"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs space-y-2">
            <h2 className="text-lg font-bold text-[#0A2540]">
              Medical & Dental Background
            </h2>
            <p><strong>Medical History:</strong> {patient.medicalHistory || "None"}</p>
            <p><strong>Medications:</strong> {patient.currentMedications || "None"}</p>
            <p><strong>Dental History:</strong> {patient.dentalHistory || "None"}</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs space-y-2">
            <h2 className="text-lg font-bold text-[#0A2540]">
              Invoices & Balances (ETB)
            </h2>
            {patient.invoices.length === 0 ? (
              <p className="text-[#475569]">No invoices yet.</p>
            ) : (
              patient.invoices.map((inv) => (
                <div key={inv.id} className="flex justify-between border-b border-[#F1F5F9] py-2">
                  <span>{inv.invoiceNumber} ({inv.status})</span>
                  <span className="font-mono font-semibold">
                    Balance: ETB {inv.balanceEtb.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
