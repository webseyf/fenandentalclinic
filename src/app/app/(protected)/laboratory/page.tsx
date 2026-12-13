"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CreditCard,
  Eye,
  FilePlus2,
  FlaskConical,
  Paperclip,
  Plus,
  Printer,
  Search,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface LabPartner {
  id: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  defaultTurnaroundDays: number;
}

interface LabCaseRow {
  id: string;
  caseNumber: string;
  caseType: string;
  procedure: string;
  teeth: string | null;
  shade: string | null;
  priority: string;
  laboratoryId: string | null;
  laboratoryName: string;
  submissionDate: string;
  expectedDelivery: string | null;
  status: string;
  clinicalInstructions: string | null;
  laboratoryNotes: string | null;
  estimatedCostEtb: number;
  actualCostEtb: number;
  paidEtb: number;
  paymentStatus: string;
  isDelayed: boolean;
  patient: { id: string; patientCode: string; fullName: string; phone: string };
  dentist: { id: string; fullName: string };
  statusHistory: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    notes: string | null;
    changedAt: string;
    changedBy: { fullName: string } | null;
  }[];
  attachments: {
    id: string;
    title: string;
    attachmentType: string;
    uploadedAt: string;
  }[];
  payments: {
    id: string;
    amountEtb: number;
    method: string;
    referenceNumber: string | null;
    paidAt: string;
    paidBy: { fullName: string };
  }[];
}

const LAB_STAGES = [
  "CREATED",
  "AWAITING_LAB_ASSIGNMENT",
  "SENT_TO_LAB",
  "IN_PROGRESS",
  "QUALITY_REVIEW",
  "READY_FOR_DELIVERY",
  "RECEIVED_BY_CLINIC",
  "READY_FOR_FITTING",
  "FITTED_COMPLETED",
  "CANCELLED",
];

const CASE_TYPES = [
  "CROWN",
  "BRIDGE",
  "DENTURE",
  "PARTIAL_DENTURE",
  "IMPLANT_RESTORATION",
  "VENEER",
  "ORTHODONTIC_APPLIANCE",
  "OTHER",
];

const fmtEtb = (n: number) =>
  `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function LaboratoryPage() {
  const [cases, setCases] = useState<LabCaseRow[]>([]);
  const [labs, setLabs] = useState<LabPartner[]>([]);
  const [patients, setPatients] = useState<{ id: string; patientCode: string; fullName: string }[]>([]);
  const [dentists, setDentists] = useState<{ id: string; fullName: string }[]>([]);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [delayedOnly, setDelayedOnly] = useState(false);

  // Create case modal
  const [createOpen, setCreateOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [dentistId, setDentistId] = useState("");
  const [laboratoryId, setLaboratoryId] = useState("");
  const [caseType, setCaseType] = useState("CROWN");
  const [procedure, setProcedure] = useState("");
  const [teeth, setTeeth] = useState("");
  const [shade, setShade] = useState("A2");
  const [priority, setPriority] = useState("NORMAL");
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [estimatedCostEtb, setEstimatedCostEtb] = useState("4500");
  const [clinicalInstructions, setClinicalInstructions] = useState("");
  const [savingCase, setSavingCase] = useState(false);

  // Partner lab modal
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [labName, setLabName] = useState("");
  const [labContact, setLabContact] = useState("");
  const [labPhone, setLabPhone] = useState("");
  const [labTurnaround, setLabTurnaround] = useState("5");

  // Detail / Manage drawer modal
  const [activeCase, setActiveCase] = useState<LabCaseRow | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [labNotesEdit, setLabNotesEdit] = useState("");
  const [actualCostEdit, setActualCostEdit] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payRef, setPayRef] = useState("");
  const [attTitle, setAttTitle] = useState("");
  const [attType, setAttType] = useState("BEFORE_PHOTO");
  const [attFile, setAttFile] = useState<File | null>(null);

  async function loadLab() {
    const res = await fetch("/api/app/laboratory");
    if (res.ok) {
      const data = await res.json();
      setCases(data.cases || []);
      setLabs(data.laboratories || []);
      setPatients(data.patients || []);
      setDentists(data.dentists || []);
      if (activeCase) {
        const refreshed = (data.cases || []).find((c: LabCaseRow) => c.id === activeCase.id);
        if (refreshed) setActiveCase(refreshed);
      }
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadLab();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateCase(e: React.FormEvent) {
    e.preventDefault();
    setSavingCase(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/laboratory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          dentistId: dentistId || undefined,
          laboratoryId: laboratoryId || undefined,
          caseType,
          procedure,
          teeth,
          shade,
          priority,
          expectedDelivery,
          estimatedCostEtb,
          clinicalInstructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create lab case");
      setCreateOpen(false);
      setProcedure("");
      setTeeth("");
      setClinicalInstructions("");
      setAlert({ type: "success", message: `Lab case ${data.labCase.caseNumber} created.` });
      loadLab();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to create lab case",
      });
    } finally {
      setSavingCase(false);
    }
  }

  async function handleAddPartnerLab(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/laboratory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "laboratory",
        name: labName,
        contactPerson: labContact,
        phone: labPhone,
        defaultTurnaroundDays: labTurnaround,
      }),
    });
    if (res.ok) {
      setLabName("");
      setLabContact("");
      setLabPhone("");
      setLabModalOpen(false);
      setAlert({ type: "success", message: "Partner dental laboratory added." });
      loadLab();
    }
  }

  async function handleUpdateCase(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCase) return;
    const res = await fetch("/api/app/laboratory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: activeCase.id,
        status: nextStatus || activeCase.status,
        statusNote,
        laboratoryNotes: labNotesEdit,
        actualCostEtb: actualCostEdit,
      }),
    });
    if (res.ok) {
      setStatusNote("");
      setAlert({ type: "success", message: "Laboratory case updated." });
      loadLab();
    }
  }

  async function handleLabPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCase) return;
    const res = await fetch("/api/app/laboratory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: activeCase.id,
        action: "payment",
        amountEtb: payAmount,
        referenceNumber: payRef,
        method: "BANK_TRANSFER",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Payment failed" });
      return;
    }
    setPayAmount("");
    setPayRef("");
    setAlert({ type: "success", message: "Lab payment recorded and logged to Expenses." });
    loadLab();
  }

  async function handleUploadAttachment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCase || !attFile) return;
    const fd = new FormData();
    fd.append("labCaseId", activeCase.id);
    fd.append("title", attTitle || attFile.name);
    fd.append("attachmentType", attType);
    fd.append("file", attFile);
    const res = await fetch("/api/app/laboratory", { method: "POST", body: fd });
    if (res.ok) {
      setAttTitle("");
      setAttFile(null);
      setAlert({ type: "success", message: "Case attachment uploaded." });
      loadLab();
    }
  }

  const delayedCount = cases.filter((c) => c.isDelayed).length;
  const filteredCases = cases.filter((c) => {
    if (statusFilter && c.status !== statusFilter) return false;
    if (delayedOnly && !c.isDelayed) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.caseNumber.toLowerCase().includes(q) ||
        c.procedure.toLowerCase().includes(q) ||
        c.patient.fullName.toLowerCase().includes(q) ||
        c.laboratoryName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dental Laboratory Management"
        subtitle="End-to-end 9-stage prosthetic & orthodontic case tracking, partner labs, attachments, and lab cost accounting."
        actions={
          <>
            <Button variant="secondary" onClick={() => setLabModalOpen(true)}>
              <Building2 className="h-3.5 w-3.5" /> Partner Labs ({labs.length})
            </Button>
            <Button
              onClick={() => {
                setPatientId(patients[0]?.id || "");
                setDentistId(dentists[0]?.id || "");
                setLaboratoryId(labs[0]?.id || "");
                setCreateOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> New Lab Case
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

      {delayedCount > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#D9232E]" />
            <span>
              <strong>{delayedCount}</strong> lab case(s) have passed their expected delivery date.
            </span>
          </div>
          <Button size="sm" variant="danger" onClick={() => setDelayedOnly((d) => !d)}>
            {delayedOnly ? "Show All Cases" : "Filter Delayed Only"}
          </Button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3">
        <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2">
          <Search className="h-4 w-4 text-[#475569]" />
          <input
            type="search"
            placeholder="Search case #, patient, procedure, or laboratory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClass}
        >
          <option value="">All Workflow Stages</option>
          {LAB_STAGES.map((st) => (
            <option key={st} value={st}>
              {st.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      {filteredCases.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-5 w-5" />}
          title="No laboratory cases match your filters"
          description="Create a new dental lab work order to track fabrication, delivery, fitting, and costs."
        />
      ) : (
        <div className="space-y-3">
          {filteredCases.map((c) => {
            const targetCost = c.actualCostEtb > 0 ? c.actualCostEtb : c.estimatedCostEtb;
            const balance = Math.max(0, targetCost - c.paidEtb);
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:border-[#0B63CE] transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#0B63CE]">{c.caseNumber}</span>
                    <Badge tone="navy">{c.caseType.replace(/_/g, " ")}</Badge>
                    <Badge
                      tone={
                        c.priority === "RUSH"
                          ? "red"
                          : c.priority === "URGENT"
                          ? "amber"
                          : "neutral"
                      }
                    >
                      {c.priority}
                    </Badge>
                    {c.isDelayed && <Badge tone="red">DELAYED</Badge>}
                  </div>
                  <p className="text-sm font-bold text-[#0A2540]">
                    {c.procedure} — {c.patient.fullName} ({c.patient.patientCode})
                  </p>
                  <p className="text-[#475569]">
                    Lab: <strong>{c.laboratoryName}</strong> · Dentist: {c.dentist.fullName}
                    {c.teeth ? ` · Teeth: #${c.teeth}` : ""}
                    {c.shade ? ` · Shade: ${c.shade}` : ""}
                  </p>
                  <p className="font-mono text-[11px] text-[#475569]">
                    Sent: {c.submissionDate} · Expected: {c.expectedDelivery || "TBD"} · Cost:{" "}
                    {fmtEtb(targetCost)} · Paid: {fmtEtb(c.paidEtb)} · Bal:{" "}
                    <strong>{fmtEtb(balance)}</strong> ({c.paymentStatus})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Badge
                    tone={
                      c.status === "FITTED_COMPLETED"
                        ? "green"
                        : c.status === "CANCELLED"
                        ? "red"
                        : "blue"
                    }
                  >
                    {c.status.replace(/_/g, " ")}
                  </Badge>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setActiveCase(c);
                      setNextStatus(c.status);
                      setLabNotesEdit(c.laboratoryNotes || "");
                      setActualCostEdit(String(c.actualCostEtb));
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" /> Manage Case
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Lab Case Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Dental Laboratory Case"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateCase} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Patient *</label>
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
            </div>
            <div>
              <label className={labelClass}>Treating Dentist *</label>
              <select
                value={dentistId}
                onChange={(e) => setDentistId(e.target.value)}
                className={inputClass}
              >
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Case Category *</label>
              <select
                value={caseType}
                onChange={(e) => setCaseType(e.target.value)}
                className={inputClass}
              >
                {CASE_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Partner Laboratory</label>
              <select
                value={laboratoryId}
                onChange={(e) => setLaboratoryId(e.target.value)}
                className={inputClass}
              >
                <option value="">Awaiting Lab Assignment</option>
                {labs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Procedure / Restoration Specification *</label>
              <input
                type="text"
                required
                value={procedure}
                onChange={(e) => setProcedure(e.target.value)}
                placeholder="e.g., Monolithic Zirconia Crown #11 & #21"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Relevant Teeth (FDI)</label>
              <input
                type="text"
                value={teeth}
                onChange={(e) => setTeeth(e.target.value)}
                placeholder="e.g., 11, 21"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelClass}>Shade</label>
                <input
                  type="text"
                  value={shade}
                  onChange={(e) => setShade(e.target.value)}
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
                  <option value="NORMAL">Normal</option>
                  <option value="URGENT">Urgent</option>
                  <option value="RUSH">Rush</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>Expected Delivery Date</label>
              <input
                type="date"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Estimated Lab Cost (ETB)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={estimatedCostEtb}
                onChange={(e) => setEstimatedCostEtb(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Clinical Instructions</label>
            <textarea
              rows={2}
              value={clinicalInstructions}
              onChange={(e) => setClinicalInstructions(e.target.value)}
              placeholder="Margin design, occlusion clearance, pontic contour..."
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingCase}>
              Create Lab Case
            </Button>
          </div>
        </form>
      </Modal>

      {/* Partner Lab Modal */}
      <Modal
        open={labModalOpen}
        onClose={() => setLabModalOpen(false)}
        title="Partner Dental Laboratories"
      >
        <div className="space-y-4 text-xs">
          <form onSubmit={handleAddPartnerLab} className="space-y-2 rounded-xl bg-[#F7F9FC] p-3">
            <p className="font-bold text-[#0A2540]">Register Partner Laboratory</p>
            <input
              type="text"
              required
              placeholder="Laboratory Name *"
              value={labName}
              onChange={(e) => setLabName(e.target.value)}
              className={inputClass}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Contact Person"
                value={labContact}
                onChange={(e) => setLabContact(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Phone"
                value={labPhone}
                onChange={(e) => setLabPhone(e.target.value)}
                className={inputClass}
              />
              <input
                type="number"
                min={1}
                placeholder="Turnaround Days"
                value={labTurnaround}
                onChange={(e) => setLabTurnaround(e.target.value)}
                className={inputClass}
              />
            </div>
            <Button type="submit" size="sm">
              Add Laboratory
            </Button>
          </form>

          <div className="divide-y divide-[#F1F5F9]">
            {labs.map((l) => (
              <div key={l.id} className="py-2 flex justify-between">
                <div>
                  <p className="font-semibold text-[#0A2540]">{l.name}</p>
                  <p className="text-[#475569]">
                    {l.contactPerson || "—"} · {l.phone || "No phone"}
                  </p>
                </div>
                <Badge tone="blue">{l.defaultTurnaroundDays}d avg</Badge>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Manage Active Lab Case Modal (Workflow, Finance, Attachments, History) */}
      <Modal
        open={Boolean(activeCase)}
        onClose={() => setActiveCase(null)}
        title={`Lab Case ${activeCase?.caseNumber || ""} — ${activeCase?.patient.fullName || ""}`}
        maxWidth="max-w-3xl"
      >
        {activeCase && (
          <div className="space-y-6 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F9FC] p-3">
              <div>
                <p className="font-bold text-[#0A2540]">{activeCase.procedure}</p>
                <p className="text-[#475569]">
                  {activeCase.laboratoryName} · Teeth: {activeCase.teeth || "—"} · Shade:{" "}
                  {activeCase.shade || "—"}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" /> Print Case Form
              </Button>
            </div>

            {activeCase.clinicalInstructions && (
              <div className="rounded-xl border border-blue-200 bg-[#EAF2FD]/60 p-3">
                <p className="font-semibold text-[#0A2540]">Clinical Instructions:</p>
                <p className="text-[#475569] mt-0.5">{activeCase.clinicalInstructions}</p>
              </div>
            )}

            {/* Status & Cost Update */}
            <form onSubmit={handleUpdateCase} className="space-y-3 border-b border-[#E2E8F0] pb-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Workflow Stage</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className={inputClass}
                  >
                    {LAB_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Actual Lab Cost (ETB)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={actualCostEdit}
                    onChange={(e) => setActualCostEdit(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Stage Transition Note</label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="e.g., Received & inspected margin"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Laboratory Technician Notes</label>
                <input
                  type="text"
                  value={labNotesEdit}
                  onChange={(e) => setLabNotesEdit(e.target.value)}
                  className={inputClass}
                />
              </div>
              <Button type="submit" size="sm">
                Save Stage & Cost Update
              </Button>
            </form>

            {/* Lab Financial Payments */}
            <div className="space-y-2 border-b border-[#E2E8F0] pb-4">
              <p className="font-bold text-[#0A2540] flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[#0B63CE]" /> Lab Charge Payments (Paid:{" "}
                {fmtEtb(activeCase.paidEtb)} / {fmtEtb(activeCase.actualCostEtb || activeCase.estimatedCostEtb)})
              </p>
              <form onSubmit={handleLabPayment} className="flex flex-wrap gap-2">
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  placeholder="Amount (ETB)"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-36 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-1.5"
                />
                <input
                  type="text"
                  placeholder="Transfer Reference #"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  className="flex-1 min-w-40 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-1.5"
                />
                <Button type="submit" size="sm" variant="navy">
                  Pay Lab & Log Expense
                </Button>
              </form>
              {activeCase.payments.length > 0 && (
                <div className="space-y-1 pt-1">
                  {activeCase.payments.map((p) => (
                    <p key={p.id} className="font-mono text-[11px] text-[#475569]">
                      {new Date(p.paidAt).toLocaleDateString()} · {fmtEtb(p.amountEtb)} ({p.method})
                      {p.referenceNumber ? ` · Ref: ${p.referenceNumber}` : ""} · by{" "}
                      {p.paidBy.fullName}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Attachments */}
            <div className="space-y-2 border-b border-[#E2E8F0] pb-4">
              <p className="font-bold text-[#0A2540] flex items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5 text-[#0B63CE]" /> Case Photos & Scans
              </p>
              <form onSubmit={handleUploadAttachment} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Title (e.g., Pre-prep photo)"
                  value={attTitle}
                  onChange={(e) => setAttTitle(e.target.value)}
                  className="flex-1 min-w-36 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-1.5"
                />
                <select
                  value={attType}
                  onChange={(e) => setAttType(e.target.value)}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-2.5 py-1.5"
                >
                  <option value="BEFORE_PHOTO">Before Photo</option>
                  <option value="AFTER_PHOTO">After Photo</option>
                  <option value="SCAN">Scan / Impression</option>
                  <option value="ORDER_FORM">Lab Order Form</option>
                </select>
                <input
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setAttFile(e.target.files?.[0] || null)}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-2.5 py-1"
                />
                <Button type="submit" size="sm" variant="secondary">
                  <FilePlus2 className="h-3.5 w-3.5" /> Upload
                </Button>
              </form>
              <div className="flex flex-wrap gap-2">
                {activeCase.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={`/api/app/laboratory/attachments/${att.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#0B63CE] hover:underline"
                  >
                    [{att.attachmentType}] {att.title}
                  </a>
                ))}
              </div>
            </div>

            {/* Status History Timeline */}
            <div className="space-y-1.5">
              <p className="font-bold text-[#0A2540]">Audit & Status History</p>
              <div className="max-h-40 overflow-y-auto divide-y divide-[#F1F5F9]">
                {activeCase.statusHistory.map((h) => (
                  <div key={h.id} className="py-1.5 flex justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#0A2540]">
                        {h.fromStatus ? `${h.fromStatus} → ` : ""}
                        {h.toStatus}
                      </span>
                      {h.notes && <span className="text-[#475569]"> · {h.notes}</span>}
                      <span className="text-[#64748B]">
                        {" "}
                        · {h.changedBy?.fullName || "System"}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#64748B]">
                      {new Date(h.changedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
