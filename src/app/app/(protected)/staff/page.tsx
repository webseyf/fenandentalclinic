"use client";

import React, { useEffect, useState } from "react";
import { Plus, Shield } from "lucide-react";

interface StaffRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  specialty: string | null;
  isActive: boolean;
}

const ROLES = [
  "SUPER_ADMIN",
  "CLINIC_MANAGER",
  "DENTIST",
  "DENTAL_ASSISTANT",
  "RECEPTIONIST",
  "ACCOUNTANT",
  "INVENTORY_MANAGER",
];

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("DENTIST");
  const [specialty, setSpecialty] = useState("");
  const [password, setPassword] = useState("");

  async function loadStaff() {
    const res = await fetch("/api/app/staff");
    if (res.ok) {
      const data = await res.json();
      setStaff(data.staff || []);
    }
  }

  useEffect(() => {
    loadStaff();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, role, specialty, password }),
    });
    if (res.ok) {
      setFullName("");
      setEmail("");
      setSpecialty("");
      setPassword("");
      loadStaff();
    }
  }

  async function updateStaff(id: string, payload: Record<string, unknown>) {
    await fetch("/api/app/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    loadStaff();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#123524]">
          Staff & Role-Based Access Control
        </h1>
        <p className="text-xs text-[#55615B]">
          Manage dentists, assistants, receptionists, accountants, and inventory officers.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#DDD5C7] bg-white p-5 space-y-3"
      >
        <h2 className="font-serif text-xl font-semibold text-[#123524]">Add Staff Account</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="email"
            required
            placeholder="Staff Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Specialty / Title"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            placeholder="Initial Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5 text-[#B88E3D]" /> Create Staff User
        </button>
      </form>

      <div className="rounded-2xl border border-[#E2E6E4] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[#55615B] border-b border-[#EFE9DD]">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Specialty</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE3]">
              {staff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-semibold text-[#123524]">{s.fullName}</td>
                  <td className="px-4 py-3 font-mono">{s.email}</td>
                  <td className="px-4 py-3">{s.specialty || "—"}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE9DD] px-2.5 py-0.5 text-[10px] font-semibold">
                      <Shield className="h-3 w-3 text-[#B88E3D]" />
                      {s.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => updateStaff(s.id, { isActive: !s.isActive })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        s.isActive
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {s.isActive ? "Active" : "Inactive"}
                    </button>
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

