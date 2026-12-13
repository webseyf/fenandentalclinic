"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Search, UserPlus, Users } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface PatientRow {
  id: string;
  patientCode: string;
  fullName: string;
  phone: string;
  gender: string | null;
  allergies: string | null;
  medicalAlerts: string | null;
  createdAt: string;
}

export default function PatientsPage() {
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("Female");
  const [address, setAddress] = useState("");
  const [allergies, setAllergies] = useState("");
  const [medicalAlerts, setMedicalAlerts] = useState("");
  const [medicalHistory, setMedicalHistory] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadPatients(query = "") {
    setLoading(true);
    try {
      const res = await fetch(`/api/app/patients?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setPatients(data.patients || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadPatients();
    });
  }, []);

  async function handleRegister(e: React.FormEvent, allowDuplicatePhone = false) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/app/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          dateOfBirth,
          gender,
          address,
          allergies,
          medicalAlerts,
          medicalHistory,
          allowDuplicatePhone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to register patient");
        return;
      }
      setShowForm(false);
      setFullName("");
      setPhone("");
      setEmail("");
      setAllergies("");
      setMedicalAlerts("");
      setMedicalHistory("");
      setSuccess(`Registered ${data.patient.fullName} (${data.patient.patientCode}).`);
      loadPatients(q);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Directory"
        subtitle="Search, register, and open unified patient charts, medical alerts, odontograms, and billing."
        actions={
          <Button onClick={() => setShowForm((s) => !s)}>
            <UserPlus className="h-3.5 w-3.5" />
            Register New Patient
          </Button>
        }
      />

      {success && (
        <AlertBanner type="success" message={success} onDismiss={() => setSuccess("")} />
      )}

      {showForm && (
        <form
          onSubmit={(e) => handleRegister(e, false)}
          className="rounded-2xl border border-[#CBD5E1] bg-white p-6 space-y-4 text-xs"
        >
          <h2 className="text-base font-bold text-[#0A2540]">New Patient Registration</h2>
          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-4">
              <span>{error}</span>
              {error.includes("duplicate") && (
                <Button
                  type="button"
                  size="sm"
                  variant="navy"
                  onClick={(e) => handleRegister(e, true)}
                >
                  Register Anyway
                </Button>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251 9XX XXX XXX"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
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
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Sub-city, Addis Ababa"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Allergies</label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g., Penicillin, Latex"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Medical Alerts</label>
              <input
                type="text"
                value={medicalAlerts}
                onChange={(e) => setMedicalAlerts(e.target.value)}
                placeholder="e.g., Hypertension, Diabetes"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Medical History</label>
              <input
                type="text"
                value={medicalHistory}
                onChange={(e) => setMedicalHistory(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <Button type="submit" loading={saving}>
            Save Patient Profile
          </Button>
        </form>
      )}

      {/* Search Bar */}
      <div className="flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2.5">
        <Search className="h-4 w-4 text-[#475569]" />
        <input
          type="search"
          placeholder="Search by patient ID (FEN-1001), name, or phone..."
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            loadPatients(e.target.value);
          }}
          className="w-full bg-transparent text-xs focus:outline-none"
        />
      </div>

      {loading ? (
        <p className="py-10 text-center text-xs text-[#475569]">Loading patient records...</p>
      ) : patients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No patients found"
          description="Register a new patient or clear your search query."
        />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Patient ID</th>
                  <th className="px-4 py-3 font-semibold">Full Name</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Alerts / Allergies</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F9FC]">
                    <td className="px-4 py-3 font-mono font-bold text-[#0B63CE]">
                      {p.patientCode}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A2540]">{p.fullName}</td>
                    <td className="px-4 py-3 font-mono">{p.phone}</td>
                    <td className="px-4 py-3">
                      {p.medicalAlerts || p.allergies ? (
                        <Badge tone="red">
                          <AlertCircle className="h-3 w-3" />
                          {p.medicalAlerts || p.allergies}
                        </Badge>
                      ) : (
                        <span className="text-[#64748B]">None recorded</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/app/patients/${p.id}`}
                        className="inline-flex items-center rounded-xl bg-[#0B63CE] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#094FA6] transition-colors"
                      >
                        Open Chart & Profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
