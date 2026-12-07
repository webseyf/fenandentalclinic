"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";

interface LabRow {
  id: string;
  procedure: string;
  laboratoryName: string;
  submissionDate: string;
  expectedDelivery: string | null;
  status: string;
  costEtb: number;
  patient: { patientCode: string; fullName: string };
  dentist: { fullName: string };
}

interface Opt {
  id: string;
  patientCode?: string;
  fullName: string;
}

export default function LaboratoryPage() {
  const [cases, setCases] = useState<LabRow[]>([]);
  const [patients, setPatients] = useState<Opt[]>([]);
  const [patientId, setPatientId] = useState("");
  const [procedure, setProcedure] = useState("");
  const [laboratoryName, setLaboratoryName] = useState("Addis Precision Dental Lab");
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [costEtb, setCostEtb] = useState(4500);

  async function loadLab() {
    const res = await fetch("/api/app/laboratory");
    if (res.ok) {
      const data = await res.json();
      setCases(data.cases || []);
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    loadLab();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/laboratory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId,
        procedure,
        laboratoryName,
        expectedDelivery,
        costEtb,
      }),
    });
    if (res.ok) {
      setProcedure("");
      loadLab();
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/app/laboratory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    loadLab();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#123524]">
          Dental Laboratory Cases
        </h1>
        <p className="text-xs text-[#55615B]">
          Track crowns, bridges, zirconia prosthetics, and orthodontic appliances sent to partner labs.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#DDD5C7] bg-white p-5 space-y-3"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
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
            placeholder="Procedure (e.g., Zirconia Crown #11)"
            value={procedure}
            onChange={(e) => setProcedure(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Laboratory Name"
            value={laboratoryName}
            onChange={(e) => setLaboratoryName(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="date"
            value={expectedDelivery}
            onChange={(e) => setExpectedDelivery(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="number"
            value={costEtb}
            onChange={(e) => setCostEtb(Number(e.target.value))}
            placeholder="Lab Cost (ETB)"
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5 text-[#B88E3D]" /> Log Lab Case
        </button>
      </form>

      <div className="space-y-3">
        {cases.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[#E2E6E4] bg-white p-5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div>
              <p className="font-semibold text-[#123524]">
                {c.procedure} — {c.patient.fullName} ({c.patient.patientCode})
              </p>
              <p className="text-[#55615B]">
                Lab: {c.laboratoryName} · Dentist: {c.dentist.fullName} · Expected:{" "}
                {c.expectedDelivery || "—"} · Cost: ETB {c.costEtb.toLocaleString()}
              </p>
            </div>
            <select
              value={c.status}
              onChange={(e) => updateStatus(c.id, e.target.value)}
              className="rounded-lg border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium"
            >
              {["ORDERED", "IN_LAB", "DELIVERED", "FITTED", "CANCELLED"].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}

