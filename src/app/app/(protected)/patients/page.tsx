"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { UserPlus, Search, AlertCircle } from "lucide-react";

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
  const [error, setError] = useState("");

  async function loadPatients(query = "") {
    const res = await fetch(`/api/app/patients?q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const data = await res.json();
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    loadPatients();
  }, []);

  async function handleRegister(e: React.FormEvent, allowDuplicatePhone = false) {
    e.preventDefault();
    setError("");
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
    loadPatients(q);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123524]">
            Patient Directory
          </h1>
          <p className="text-xs text-[#55615B]">
            Search, register, and open unified dental records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2.5 text-xs font-medium text-[#FAF7F2]"
        >
          <UserPlus className="h-3.5 w-3.5 text-[#B88E3D]" />
          Register New Patient
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={(e) => handleRegister(e, false)}
          className="rounded-2xl border border-[#DDD5C7] bg-white p-6 space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-[#123524]">
            New Patient Registration
          </h2>
          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-4">
              <span>{error}</span>
              {error.includes("duplicate") && (
                <button
                  type="button"
                  onClick={(e) => handleRegister(e, true)}
                  className="shrink-0 rounded-lg bg-amber-800 px-3 py-1 text-white"
                >
                  Register Anyway
                </button>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Phone *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+251 9XX XXX XXX"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Sub-city, Addis Ababa"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Allergies</label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g., Penicillin, Latex"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Medical Alerts</label>
              <input
                type="text"
                value={medicalAlerts}
                onChange={(e) => setMedicalAlerts(e.target.value)}
                placeholder="e.g., Hypertension, Diabetes"
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Medical History</label>
              <input
                type="text"
                value={medicalHistory}
                onChange={(e) => setMedicalHistory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#123524] px-6 py-2 text-xs font-medium text-white"
          >
            Save Patient Profile
          </button>
        </form>
      )}

      {/* Search Bar */}
      <div className="flex items-center gap-2 rounded-2xl border border-[#E2E6E4] bg-white px-4 py-2.5">
        <Search className="h-4 w-4 text-[#55615B]" />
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

      {/* Table */}
      <div className="rounded-2xl border border-[#E2E6E4] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[#55615B] border-b border-[#EFE9DD]">
              <tr>
                <th className="px-4 py-3 font-semibold">Patient ID</th>
                <th className="px-4 py-3 font-semibold">Full Name</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Alerts / Allergies</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE3]">
              {patients.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF7F2]">
                  <td className="px-4 py-3 font-mono font-semibold text-[#123524]">
                    {p.patientCode}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#1E2421]">{p.fullName}</td>
                  <td className="px-4 py-3">{p.phone}</td>
                  <td className="px-4 py-3">
                    {p.medicalAlerts || p.allergies ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700">
                        <AlertCircle className="h-3 w-3" />
                        {p.medicalAlerts || p.allergies}
                      </span>
                    ) : (
                      <span className="text-[#55615B]">None recorded</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/app/patients/${p.id}`}
                      className="rounded-lg bg-[#123524] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#0B2217]"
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
    </div>
  );
}

