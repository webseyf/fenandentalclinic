"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Pill, Plus, Printer, Search } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SearchableSelect,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";
import { downloadPrescriptionPdf } from "@/lib/pdf-export";

interface RxRow {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
  issuedAt: string;
  patient: {
    id: string;
    patientCode: string;
    fullName: string;
    phone?: string | null;
    dateOfBirth?: string | null;
    allergies?: string | null;
  };
  prescriber: { fullName: string; specialty: string | null };
}

interface PatientOpt {
  id: string;
  patientCode: string;
  fullName: string;
  phone?: string;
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

  // Search & Filter
  const [search, setSearch] = useState("");
  const [filterPatientId, setFilterPatientId] = useState("");

  // Printable Rx Modal
  const [printRx, setPrintRx] = useState<RxRow | null>(null);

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

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: p.id,
        label: p.fullName,
        sublabel: `${p.patientCode}${p.phone ? ` · ${p.phone}` : ""}`,
      })),
    [patients]
  );

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId) {
      setAlert({ type: "error", message: "Please select a patient." });
      return;
    }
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
      setAlert({ type: "success", message: "Prescription issued and ready to print or download." });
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

  const filtered = useMemo(() => {
    return prescriptions.filter((rx) => {
      if (filterPatientId && rx.patient.id !== filterPatientId) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          rx.medication.toLowerCase().includes(q) ||
          rx.patient.fullName.toLowerCase().includes(q) ||
          rx.patient.patientCode.toLowerCase().includes(q) ||
          rx.prescriber.fullName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [prescriptions, filterPatientId, search]);

  function downloadSingleRx(rx: RxRow) {
    downloadPrescriptionPdf({
      patientName: rx.patient.fullName,
      patientCode: rx.patient.patientCode,
      patientPhone: rx.patient.phone,
      patientDob: rx.patient.dateOfBirth,
      allergies: rx.patient.allergies,
      prescriptions: [
        {
          medication: rx.medication,
          dosage: rx.dosage,
          frequency: rx.frequency,
          duration: rx.duration,
          instructions: rx.instructions,
          issuedAt: rx.issuedAt,
          prescriberName: rx.prescriber.fullName,
          prescriberSpecialty: rx.prescriber.specialty,
        },
      ],
      filename: `Rx-${rx.patient.patientCode}-${rx.medication.replace(/[^A-Za-z0-9]/g, "")}.pdf`,
    });
  }

  function downloadFilteredPatientSummary() {
    if (!filterPatientId || filtered.length === 0) return;
    const p = filtered[0].patient;
    downloadPrescriptionPdf({
      patientName: p.fullName,
      patientCode: p.patientCode,
      patientPhone: p.phone,
      patientDob: p.dateOfBirth,
      allergies: p.allergies,
      prescriptions: filtered.map((rx) => ({
        medication: rx.medication,
        dosage: rx.dosage,
        frequency: rx.frequency,
        duration: rx.duration,
        instructions: rx.instructions,
        issuedAt: rx.issuedAt,
        prescriberName: rx.prescriber.fullName,
        prescriberSpecialty: rx.prescriber.specialty,
      })),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prescriptions (Rx)"
        subtitle="Clinician-issued prescriptions with patient search, printable Rx slips, and instant PDF downloads."
        actions={
          <>
            {filterPatientId && filtered.length > 0 && (
              <Button variant="secondary" onClick={downloadFilteredPatientSummary}>
                <Download className="h-4 w-4" /> Download Patient&apos;s All Rx (PDF)
              </Button>
            )}
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print List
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

      <form
        onSubmit={handleIssue}
        className="no-print rounded-2xl border border-[#CBD5E1] bg-white p-6 space-y-4 text-sm shadow-sm"
      >
        <h2 className="text-lg font-bold text-[#0A2540]">Issue New Prescription</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Patient *</label>
            <SearchableSelect
              value={patientId}
              onChange={setPatientId}
              options={patientOptions}
              placeholder="Select patient..."
              searchPlaceholder="Search name, code, or phone..."
            />
          </div>
          <div>
            <label className={labelClass}>Medication *</label>
            <input
              type="text"
              required
              placeholder="e.g., Amoxicillin 500mg"
              value={medication}
              onChange={(e) => setMedication(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Dosage *</label>
            <input
              type="text"
              required
              placeholder="e.g., 1 capsule / 500mg"
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Frequency *</label>
            <input
              type="text"
              required
              placeholder="e.g., TID / every 8h"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Duration *</label>
            <input
              type="text"
              required
              placeholder="e.g., 5 days"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Patient Instructions</label>
            <input
              type="text"
              placeholder="e.g., Take after meals"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <Button type="submit" loading={saving}>
          <Plus className="h-4 w-4" /> Issue Prescription
        </Button>
      </form>

      {/* Search & Patient Filter */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-12">
        <div className="sm:col-span-7 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[#475569]" />
          <input
            type="search"
            placeholder="Search medication, patient name/code, or dentist..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <SearchableSelect
            value={filterPatientId}
            onChange={setFilterPatientId}
            options={patientOptions}
            emptyOptionLabel="All Patients"
            searchPlaceholder="Filter prescriptions by patient..."
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Pill className="h-6 w-6" />}
          title="No prescriptions match"
          description="Authorized clinicians can issue patient prescriptions above or adjust the search filters."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((rx) => (
            <div
              key={rx.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-base text-[#0A2540]">
                    {rx.medication} — {rx.dosage}
                  </p>
                  <Badge tone="blue">
                    {rx.frequency} · {rx.duration}
                  </Badge>
                </div>
                <p className="text-[#475569]">
                  Patient:{" "}
                  <strong className="font-mono text-[#0B63CE]">{rx.patient.patientCode}</strong>{" "}
                  <strong>{rx.patient.fullName}</strong> · Prescriber: {rx.prescriber.fullName}
                </p>
                {rx.instructions && <p className="text-[#0F172A]">Instructions: {rx.instructions}</p>}
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <span className="font-mono text-xs text-[#64748B] mr-1">
                  {new Date(rx.issuedAt).toLocaleDateString()}
                </span>
                <Button size="sm" variant="secondary" onClick={() => setPrintRx(rx)}>
                  <Printer className="h-3.5 w-3.5" /> Print Rx
                </Button>
                <Button size="sm" onClick={() => downloadSingleRx(rx)}>
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Printable Official Rx Modal */}
      <Modal
        open={Boolean(printRx)}
        onClose={() => setPrintRx(null)}
        title="Official Dental Prescription (Rx)"
        maxWidth="max-w-lg"
      >
        {printRx && (
          <div className="space-y-5 text-sm">
            <div className="text-center border-b border-[#E2E8F0] pb-4">
              <p className="text-lg font-bold text-[#0A2540]">FENAN DENTAL CLINIC</p>
              <p className="text-xs text-[#475569]">Goro Adebabay, Addis Ababa · +251 912 819 999</p>
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7F9FC] p-3.5 text-xs">
              <div>
                <p className="text-[#64748B]">Patient</p>
                <p className="font-bold text-sm text-[#0A2540]">
                  {printRx.patient.fullName} ({printRx.patient.patientCode})
                </p>
              </div>
              <div className="text-right">
                <p className="text-[#64748B]">Issued Date</p>
                <p className="font-mono font-semibold text-[#0A2540]">
                  {new Date(printRx.issuedAt).toLocaleDateString()}
                </p>
              </div>
              {printRx.patient.allergies && (
                <p className="col-span-2 font-semibold text-red-700">
                  Allergies: {printRx.patient.allergies}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#CBD5E1] p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B63CE]">Rx</p>
              <p className="text-lg font-bold text-[#0A2540]">{printRx.medication}</p>
              <p className="text-sm text-[#0F172A]">
                Dosage: <strong>{printRx.dosage}</strong> · Frequency:{" "}
                <strong>{printRx.frequency}</strong> · Duration: <strong>{printRx.duration}</strong>
              </p>
              {printRx.instructions && (
                <p className="text-sm text-[#475569]">Instructions: {printRx.instructions}</p>
              )}
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] flex justify-between items-end text-xs text-[#475569]">
              <div>
                <p className="font-semibold text-[#0A2540]">{printRx.prescriber.fullName}</p>
                {printRx.prescriber.specialty && <p>{printRx.prescriber.specialty}</p>}
              </div>
              <p>Signature: ______________________</p>
            </div>

            <div className="no-print grid grid-cols-2 gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => downloadSingleRx(printRx)}>
                <Download className="h-4 w-4" /> Download PDF
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Rx Slip
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
