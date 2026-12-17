"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  Download,
  Edit3,
  Lock,
  Plus,
  FileCheck2,
  GitBranch,
  Printer,
} from "lucide-react";
import { OdontogramChart, type ToothRecordItem } from "@/components/app/OdontogramChart";
import {
  AlertBanner,
  Badge,
  Button,
  Modal,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";
import { downloadPatientRecordPdf, downloadPrescriptionPdf } from "@/lib/pdf-export";

interface PatientDetail {
  id: string;
  patientCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  address: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  medicalHistory: string | null;
  allergies: string | null;
  currentMedications: string | null;
  medicalAlerts: string | null;
  dentalHistory: string | null;
  toothRecords: ToothRecordItem[];
  appointments: {
    id: string;
    serviceName: string;
    scheduledStart: string;
    status: string;
    dentist: { fullName: string } | null;
  }[];
  visits: {
    id: string;
    visitDate: string;
    chiefComplaint: string | null;
    clinicalExamination: string | null;
    diagnosis: string | null;
    treatmentPerformed: string | null;
    clinicalNotes: string | null;
    followUpInstructions: string | null;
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
  prescriptions: {
    id: string;
    medication: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string | null;
    issuedAt: string;
    prescriber: { fullName: string; specialty?: string | null };
  }[];
  documents: {
    id: string;
    title: string;
    category: string;
    fileUrl: string;
    uploadedAt: string;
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
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Edit profile modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    dateOfBirth: "",
    gender: "Female",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    allergies: "",
    medicalAlerts: "",
    currentMedications: "",
    medicalHistory: "",
    dentalHistory: "",
  });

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
    queueMicrotask(() => {
      void loadPatient();
    });
  }, [loadPatient]);

  function openEditProfile() {
    if (!patient) return;
    setEditForm({
      fullName: patient.fullName,
      phone: patient.phone,
      email: patient.email || "",
      dateOfBirth: patient.dateOfBirth || "",
      gender: patient.gender || "Female",
      address: patient.address || "",
      emergencyContactName: patient.emergencyContactName || "",
      emergencyContactPhone: patient.emergencyContactPhone || "",
      allergies: patient.allergies || "",
      medicalAlerts: patient.medicalAlerts || "",
      currentMedications: patient.currentMedications || "",
      medicalHistory: patient.medicalHistory || "",
      dentalHistory: patient.dentalHistory || "",
    });
    setEditOpen(true);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/app/patients/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    if (res.ok) {
      setEditOpen(false);
      setAlert({ type: "success", message: "Patient profile and medical alerts updated." });
      loadPatient();
    } else {
      setAlert({ type: "error", message: "Failed to update patient profile." });
    }
  }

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
      setAlert({ type: "success", message: "Clinical visit draft saved." });
      loadPatient();
    }
  }

  async function finalizeVisit(visitId: string) {
    const res = await fetch("/api/app/visits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: visitId, finalize: true }),
    });
    if (res.ok) {
      setAlert({ type: "success", message: "Clinical record finalized and locked." });
      loadPatient();
    }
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
      setAlert({ type: "success", message: `Saved periodontal entry for Tooth #${perioFdi}.` });
      loadPatient();
    }
  }

  if (!patient) {
    return <p className="p-8 text-xs text-[#475569]">Loading patient record...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/app/patients"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B63CE] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Patients
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0A2540]">{patient.fullName}</h1>
            <Badge tone="blue">{patient.patientCode}</Badge>
          </div>
          <p className="text-xs text-[#475569]">
            {patient.phone} · {patient.gender || "—"} · DOB: {patient.dateOfBirth || "—"} ·{" "}
            {patient.address || "Addis Ababa"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => downloadPatientRecordPdf({ patient })}
          >
            <Download className="h-4 w-4" /> Download Full Record (PDF)
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print Chart
          </Button>
          <Button onClick={openEditProfile}>
            <Edit3 className="h-4 w-4" /> Edit Profile & Alerts
          </Button>
        </div>
      </div>

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Medical Alert Banner */}
      {(patient.medicalAlerts || patient.allergies) && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-900 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#D9232E] mt-0.5" />
          <div>
            <p className="font-bold">Clinical Medical Alert / Allergy</p>
            <p>
              {patient.medicalAlerts} {patient.allergies ? `· Allergies: ${patient.allergies}` : ""}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "odontogram", label: "Interactive Odontogram (FDI)" },
          { key: "clinical", label: `Clinical Examinations (${patient.visits.length})` },
          { key: "periodontal", label: `Periodontal Chart (${patient.perioEntries.length})` },
          { key: "overview", label: "Unified Chart, Plans, Rx & Billing" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              tab === t.key
                ? "bg-[#0B63CE] text-white"
                : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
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
            className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0A2540]">
                {amendmentOfId ? "Create Formal Amendment" : "New Clinical Visit Note (Draft)"}
              </h2>
              {amendmentOfId && (
                <button
                  type="button"
                  onClick={() => setAmendmentOfId(null)}
                  className="text-xs font-semibold text-[#0B63CE] underline cursor-pointer"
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
              className={inputClass}
            />
            <textarea
              rows={2}
              placeholder="Clinical Examination Findings"
              value={clinicalExamination}
              onChange={(e) => setClinicalExamination(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Diagnosis (Clinician-entered)"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Treatment Performed"
              value={treatmentPerformed}
              onChange={(e) => setTreatmentPerformed(e.target.value)}
              className={inputClass}
            />
            <textarea
              rows={2}
              placeholder="Clinical Notes"
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Follow-up Instructions"
              value={followUpInstructions}
              onChange={(e) => setFollowUpInstructions(e.target.value)}
              className={inputClass}
            />
            <Button type="submit">
              <Plus className="h-3.5 w-3.5" />
              {amendmentOfId ? "Save Amendment Draft" : "Save Visit Draft"}
            </Button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-base font-bold text-[#0A2540]">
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
                    <Badge tone={v.status === "FINALIZED" ? "green" : "amber"}>
                      {v.status === "FINALIZED" && <Lock className="h-2.5 w-2.5" />}
                      {v.status}
                    </Badge>
                  </div>
                  {v.amendmentOfId && (
                    <p className="text-[11px] font-medium text-amber-800">
                      Amendment: {v.amendmentReason || "Follow-up correction"}
                    </p>
                  )}
                  {v.chiefComplaint && <p><strong>CC:</strong> {v.chiefComplaint}</p>}
                  {v.clinicalExamination && <p><strong>Exam:</strong> {v.clinicalExamination}</p>}
                  {v.diagnosis && <p><strong>Dx:</strong> {v.diagnosis}</p>}
                  {v.treatmentPerformed && <p><strong>Tx:</strong> {v.treatmentPerformed}</p>}
                  {v.clinicalNotes && <p className="text-[#475569]">{v.clinicalNotes}</p>}
                  {v.followUpInstructions && (
                    <p className="text-[#0B63CE]">Follow-up: {v.followUpInstructions}</p>
                  )}
                  <div className="pt-1 flex gap-2">
                    {v.status === "DRAFT" ? (
                      <Button size="sm" variant="navy" onClick={() => finalizeVisit(v.id)}>
                        <FileCheck2 className="h-3 w-3" /> Finalize & Sign Record
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setAmendmentOfId(v.id)}
                      >
                        <GitBranch className="h-3 w-3" /> Add Amendment
                      </Button>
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
            className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs"
          >
            <h2 className="text-base font-bold text-[#0A2540]">
              Record Periodontal Measurement
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>FDI Tooth</label>
                <input
                  type="number"
                  value={perioFdi}
                  onChange={(e) => setPerioFdi(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Mobility (0-3)</label>
                <input
                  type="number"
                  min={0}
                  max={3}
                  value={mobility}
                  onChange={(e) => setMobility(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>6-Point Probing Depths (mm)</label>
              <input
                type="text"
                value={probingDepths}
                onChange={(e) => setProbingDepths(e.target.value)}
                className={inputClass}
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bop}
                onChange={(e) => setBop(e.target.checked)}
              />
              Bleeding on Probing (BOP)
            </label>
            <Button type="submit">Save Perio Entry</Button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <h2 className="text-base font-bold text-[#0A2540]">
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
                    <Badge tone={pe.bleedingOnProbing ? "red" : "green"}>
                      {pe.bleedingOnProbing ? "BOP +" : "BOP -"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-sm">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2">
            <h2 className="text-base font-bold text-[#0A2540]">
              Medical & Dental Background
            </h2>
            <p><strong>Medical History:</strong> {patient.medicalHistory || "None"}</p>
            <p><strong>Allergies:</strong> {patient.allergies || "None"}</p>
            <p><strong>Medications:</strong> {patient.currentMedications || "None"}</p>
            <p><strong>Dental History:</strong> {patient.dentalHistory || "None"}</p>
            <p>
              <strong>Emergency Contact:</strong>{" "}
              {patient.emergencyContactName
                ? `${patient.emergencyContactName} (${patient.emergencyContactPhone || ""})`
                : "Not recorded"}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2">
            <h2 className="text-base font-bold text-[#0A2540]">
              Invoices & Balances (ETB)
            </h2>
            {patient.invoices.length === 0 ? (
              <p className="text-[#475569]">No invoices yet.</p>
            ) : (
              patient.invoices.map((inv) => (
                <div key={inv.id} className="flex justify-between border-b border-[#F1F5F9] py-2">
                  <span>{inv.invoiceNumber} ({inv.status})</span>
                  <span className="font-mono font-semibold">
                    Balance: ETB{" "}
                    {Number(inv.balanceEtb).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0A2540]">
                Prescriptions ({patient.prescriptions.length})
              </h2>
              {patient.prescriptions.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    downloadPrescriptionPdf({
                      patientName: patient.fullName,
                      patientCode: patient.patientCode,
                      patientPhone: patient.phone,
                      patientDob: patient.dateOfBirth,
                      allergies: patient.allergies,
                      prescriptions: patient.prescriptions.map((rx) => ({
                        medication: rx.medication,
                        dosage: rx.dosage,
                        frequency: rx.frequency,
                        duration: rx.duration,
                        instructions: rx.instructions,
                        issuedAt: rx.issuedAt,
                        prescriberName: rx.prescriber.fullName,
                        prescriberSpecialty: rx.prescriber.specialty,
                      })),
                    })
                  }
                >
                  <Download className="h-3.5 w-3.5" /> Download Rx PDF
                </Button>
              )}
            </div>
            {patient.prescriptions.length === 0 ? (
              <p className="text-[#475569]">No prescriptions recorded.</p>
            ) : (
              patient.prescriptions.map((rx) => (
                <div key={rx.id} className="border-b border-[#F1F5F9] py-2">
                  <p className="font-semibold text-[#0A2540]">
                    {rx.medication} — {rx.dosage} ({rx.frequency}, {rx.duration})
                  </p>
                  <p className="text-[#475569]">
                    Prescribed by {rx.prescriber.fullName} ·{" "}
                    {new Date(rx.issuedAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2">
            <h2 className="text-base font-bold text-[#0A2540]">
              Appointments & Clinical Documents
            </h2>
            {patient.appointments.slice(0, 5).map((a) => (
              <div key={a.id} className="flex justify-between border-b border-[#F1F5F9] py-1.5">
                <span>
                  {a.serviceName} ({a.dentist?.fullName || "Unassigned"})
                </span>
                <span className="font-mono">
                  {new Date(a.scheduledStart).toLocaleDateString()} · {a.status}
                </span>
              </div>
            ))}
            {patient.documents.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {patient.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={`/api/app/documents/${doc.id}/file`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1 font-semibold text-[#0B63CE] hover:underline"
                  >
                    [{doc.category}] {doc.title}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Patient Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Patient Profile: ${patient.patientCode}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={saveProfile} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                required
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone *</label>
              <input
                type="tel"
                required
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type="date"
                value={editForm.dateOfBirth}
                onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Gender</label>
              <select
                value={editForm.gender}
                onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                className={inputClass}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Address</label>
              <input
                type="text"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Allergies</label>
              <input
                type="text"
                value={editForm.allergies}
                onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Medical Alerts</label>
              <input
                type="text"
                value={editForm.medicalAlerts}
                onChange={(e) => setEditForm({ ...editForm, medicalAlerts: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Current Medications</label>
              <input
                type="text"
                value={editForm.currentMedications}
                onChange={(e) =>
                  setEditForm({ ...editForm, currentMedications: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Emergency Contact Name & Phone</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Name"
                  value={editForm.emergencyContactName}
                  onChange={(e) =>
                    setEditForm({ ...editForm, emergencyContactName: e.target.value })
                  }
                  className={inputClass}
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  value={editForm.emergencyContactPhone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, emergencyContactPhone: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
          <div>
            <label className={labelClass}>Medical History</label>
            <textarea
              rows={2}
              value={editForm.medicalHistory}
              onChange={(e) => setEditForm({ ...editForm, medicalHistory: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Dental History</label>
            <textarea
              rows={2}
              value={editForm.dentalHistory}
              onChange={(e) => setEditForm({ ...editForm, dentalHistory: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Patient Record</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
