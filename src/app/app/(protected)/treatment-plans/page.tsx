"use client";

import React, { useEffect, useState } from "react";
import { Plus, Receipt, CheckCircle2 } from "lucide-react";

interface PlanRow {
  id: string;
  title: string;
  diagnosis: string | null;
  affectedTeeth: string | null;
  procedureName: string;
  priority: string;
  estimatedCostEtb: number;
  status: string;
  patientConsent: boolean;
  patient: { id: string; patientCode: string; fullName: string };
  dentist: { id: string; fullName: string };
  invoices: { id: string; invoiceNumber: string; status: string }[];
}

interface SelectItem {
  id: string;
  patientCode?: string;
  fullName: string;
}

export default function TreatmentPlansPage() {
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [patients, setPatients] = useState<SelectItem[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [affectedTeeth, setAffectedTeeth] = useState("");
  const [procedureName, setProcedureName] = useState("");
  const [estimatedCostEtb, setEstimatedCostEtb] = useState(5000);
  const [priority, setPriority] = useState("ROUTINE");

  async function loadPlans() {
    const res = await fetch("/api/app/treatment-plans");
    if (res.ok) {
      const data = await res.json();
      setPlans(data.plans || []);
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/treatment-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId,
        title,
        diagnosis,
        affectedTeeth,
        procedureName,
        estimatedCostEtb,
        priority,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setTitle("");
      setDiagnosis("");
      setAffectedTeeth("");
      setProcedureName("");
      loadPlans();
    }
  }

  async function updatePlan(id: string, payload: Record<string, unknown>) {
    await fetch("/api/app/treatment-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    loadPlans();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123524]">Treatment Plans</h1>
          <p className="text-xs text-[#55615B]">
            Phased dental treatment planning connected directly to patient consent and ETB billing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5 text-[#B88E3D]" />
          New Treatment Plan
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[#DDD5C7] bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Patient *</label>
              <select
                required
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="">Select Patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.patientCode} — {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Plan Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Upper Anterior Zirconia Crown"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Procedure *</label>
              <input
                type="text"
                required
                value={procedureName}
                onChange={(e) => setProcedureName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                Affected Teeth (FDI)
              </label>
              <input
                type="text"
                value={affectedTeeth}
                onChange={(e) => setAffectedTeeth(e.target.value)}
                placeholder="e.g., 11, 21"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                Estimated Cost (ETB)
              </label>
              <input
                type="number"
                required
                value={estimatedCostEtb}
                onChange={(e) => setEstimatedCostEtb(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="ROUTINE">Routine</option>
                <option value="ELECTIVE">Elective</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
          >
            Save Treatment Plan
          </button>
        </form>
      )}

      <div className="space-y-3">
        {plans.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-[#E2E6E4] bg-white p-5 flex flex-col justify-between gap-4 md:flex-row md:items-center text-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#B88E3D]">
                  {p.patient.patientCode}
                </span>
                <span className="font-serif text-lg font-semibold text-[#123524]">
                  {p.title}
                </span>
                <span className="rounded-full bg-[#EFE9DD] px-2.5 py-0.5 text-[10px] font-semibold">
                  {p.status}
                </span>
              </div>
              <p className="text-[#55615B]">
                Patient: {p.patient.fullName} · Procedure: {p.procedureName} · Teeth:{" "}
                {p.affectedTeeth || "—"} · Dentist: {p.dentist.fullName}
              </p>
              <p className="font-mono font-semibold text-[#123524]">
                Estimated: ETB {p.estimatedCostEtb.toLocaleString()}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!p.patientConsent && (
                <button
                  type="button"
                  onClick={() =>
                    updatePlan(p.id, { patientConsent: true, status: "APPROVED" })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#123524] px-3 py-1.5 text-[11px] font-medium text-white"
                >
                  <CheckCircle2 className="h-3 w-3" /> Record Consent & Approve
                </button>
              )}
              {p.invoices.length === 0 ? (
                <button
                  type="button"
                  onClick={() => updatePlan(p.id, { generateInvoice: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#123524] px-3 py-1.5 text-[11px] font-medium text-[#123524]"
                >
                  <Receipt className="h-3 w-3" /> Generate Invoice
                </button>
              ) : (
                <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
                  Invoiced: {p.invoices[0].invoiceNumber}
                </span>
              )}
              <select
                value={p.status}
                onChange={(e) => updatePlan(p.id, { status: e.target.value })}
                className="rounded-lg border border-[#DDD5C7] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px]"
              >
                {[
                  "PROPOSED",
                  "AWAITING_APPROVAL",
                  "APPROVED",
                  "IN_PROGRESS",
                  "COMPLETED",
                  "CANCELLED",
                ].map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

