"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileText, Plus, Printer, Receipt, Search } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  PageHeader,
  SearchableSelect,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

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
  const [services, setServices] = useState<
    { id: string; nameEn: string; defaultPriceEtb: number }[]
  >([]);
  const [showForm, setShowForm] = useState(false);

  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [affectedTeeth, setAffectedTeeth] = useState("");
  const [procedureName, setProcedureName] = useState("");
  const [estimatedCostEtb, setEstimatedCostEtb] = useState(5000);
  const [priority, setPriority] = useState("ROUTINE");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function loadPlans() {
    const [pRes, bRes] = await Promise.all([
      fetch("/api/app/treatment-plans"),
      fetch("/api/public/booking-options"),
    ]);
    if (pRes.ok) {
      const data = await pRes.json();
      setPlans(data.plans || []);
      setPatients(data.patients || []);
    }
    if (bRes.ok) {
      const bd = await bRes.json();
      setServices(bd.services || []);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadPlans();
    });
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    try {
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save plan");
      setShowForm(false);
      setTitle("");
      setDiagnosis("");
      setAffectedTeeth("");
      setProcedureName("");
      setAlert({ type: "success", message: "Treatment plan created." });
      loadPlans();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save treatment plan",
      });
    } finally {
      setSaving(false);
    }
  }

  async function updatePlan(id: string, payload: Record<string, unknown>) {
    const res = await fetch("/api/app/treatment-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      setAlert({
        type: "success",
        message: payload.generateInvoice
          ? "Invoice generated from treatment plan."
          : "Treatment plan updated.",
      });
      loadPlans();
    }
  }

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: p.id,
        label: p.fullName,
        sublabel: p.patientCode,
      })),
    [patients]
  );

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.procedureName.toLowerCase().includes(q) ||
          p.patient.fullName.toLowerCase().includes(q) ||
          p.patient.patientCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [plans, statusFilter, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Treatment Plans & Consent Estimates"
        subtitle="Phased dental treatment planning connected directly to clinic services, patient consent, and ETB invoicing."
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print Estimates
            </Button>
            <Button onClick={() => setShowForm((s) => !s)}>
              <Plus className="h-3.5 w-3.5" /> New Treatment Plan
            </Button>
          </>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="no-print rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Patient *</label>
              <SearchableSelect
                value={patientId}
                onChange={setPatientId}
                options={patientOptions}
                placeholder="Select patient..."
                searchPlaceholder="Search patient name or code..."
              />
            </div>
            <div>
              <label className={labelClass}>Plan Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Upper Anterior Zirconia Crown"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Catalogue Service (Auto-fills Price)</label>
              <select
                onChange={(e) => {
                  const s = services.find((x) => x.id === e.target.value);
                  if (s) {
                    setProcedureName(s.nameEn);
                    setEstimatedCostEtb(s.defaultPriceEtb);
                    if (!title) setTitle(s.nameEn);
                  }
                }}
                className={inputClass}
              >
                <option value="">Choose service or enter custom below...</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn} (ETB {s.defaultPriceEtb.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Procedure *</label>
              <input
                type="text"
                required
                value={procedureName}
                onChange={(e) => setProcedureName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Affected Teeth (FDI)</label>
              <input
                type="text"
                value={affectedTeeth}
                onChange={(e) => setAffectedTeeth(e.target.value)}
                placeholder="e.g., 11, 21"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Estimated Cost (ETB) *</label>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={estimatedCostEtb}
                onChange={(e) => setEstimatedCostEtb(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className={inputClass}
              >
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="ROUTINE">Routine</option>
                <option value="ELECTIVE">Elective</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Diagnosis / Clinical Rationale</label>
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <Button type="submit" loading={saving}>
            Save Treatment Plan
          </Button>
        </form>
      )}

      <div className="no-print grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3">
        <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[#475569]" />
          <input
            type="search"
            placeholder="Search treatment plan, procedure, or patient..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClass}
        >
          <option value="">All Plan Statuses</option>
          {["PROPOSED", "AWAITING_APPROVAL", "APPROVED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map(
            (st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, " ")}
              </option>
            )
          )}
        </select>
      </div>

      {filteredPlans.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No treatment plans recorded"
          description="Create a phased treatment plan with ETB estimates and record patient consent."
        />
      ) : (
        <div className="space-y-3">
          {filteredPlans.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between gap-4 md:flex-row md:items-center text-sm"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#0B63CE]">
                    {p.patient.patientCode}
                  </span>
                  <span className="text-base font-bold text-[#0A2540]">{p.title}</span>
                  <Badge tone={p.status === "COMPLETED" ? "green" : "blue"}>
                    {p.status}
                  </Badge>
                </div>
                <p className="text-[#475569]">
                  Patient: {p.patient.fullName} · Procedure: {p.procedureName} · Teeth:{" "}
                  {p.affectedTeeth || "—"} · Dentist: {p.dentist.fullName}
                </p>
                <p className="font-mono font-bold text-[#0A2540]">
                  Estimated: ETB {p.estimatedCostEtb.toLocaleString()}
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                {!p.patientConsent && (
                  <Button
                    size="sm"
                    onClick={() =>
                      updatePlan(p.id, { patientConsent: true, status: "APPROVED" })
                    }
                  >
                    <CheckCircle2 className="h-3 w-3" /> Record Consent & Approve
                  </Button>
                )}
                {p.invoices.length === 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => updatePlan(p.id, { generateInvoice: true })}
                  >
                    <Receipt className="h-3 w-3" /> Generate Invoice
                  </Button>
                ) : (
                  <Badge tone="green">Invoiced: {p.invoices[0].invoiceNumber}</Badge>
                )}
                <select
                  value={p.status}
                  onChange={(e) => updatePlan(p.id, { status: e.target.value })}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-2.5 py-1.5 text-[11px] font-semibold"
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
      )}
    </div>
  );
}
