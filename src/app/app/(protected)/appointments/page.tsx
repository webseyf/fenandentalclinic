"use client";

import React, { useEffect, useState } from "react";
import { Calendar as CalendarIcon, Plus } from "lucide-react";

interface Appointment {
  id: string;
  serviceName: string;
  appointmentType: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
  guestName: string | null;
  patient: { id: string; patientCode: string; fullName: string } | null;
  dentist: { id: string; fullName: string } | null;
  chair: { id: string; name: string } | null;
}

interface SelectOption {
  id: string;
  fullName?: string;
  name?: string;
  patientCode?: string;
  slug?: string;
  nameEn?: string;
  defaultDurationMin?: number;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [dentists, setDentists] = useState<SelectOption[]>([]);
  const [chairs, setChairs] = useState<SelectOption[]>([]);
  const [services, setServices] = useState<SelectOption[]>([]);
  const [patients, setPatients] = useState<SelectOption[]>([]);
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [filterDentist, setFilterDentist] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [patientId, setPatientId] = useState("");
  const [dentistId, setDentistId] = useState("");
  const [chairId, setChairId] = useState("");
  const [serviceSlug, setServiceSlug] = useState("teeth-cleaning");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("09:30");
  const [durationMin, setDurationMin] = useState(30);
  const [error, setError] = useState("");

  async function loadAll() {
    const res = await fetch("/api/app/appointments");
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments || []);
      setDentists(data.dentists || []);
      setChairs(data.chairs || []);
      setServices(data.services || []);
      setPatients(data.patients || []);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const svc = services.find((s) => s.slug === serviceSlug);
    const res = await fetch("/api/app/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: patientId || undefined,
        dentistId: dentistId || undefined,
        chairId: chairId || undefined,
        serviceSlug,
        serviceName: svc?.nameEn || "Dental Consultation",
        scheduledStart: `${date}T${time}:00`,
        durationMin,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to schedule appointment");
      return;
    }
    setShowForm(false);
    loadAll();
  }

  const now = new Date();
  const visible = appointments.filter((a) => {
    if (filterDentist && a.dentist?.id !== filterDentist) return false;
    if (filterStatus && a.status !== filterStatus) return false;
    const d = new Date(a.scheduledStart);
    if (view === "day") {
      return d.toDateString() === now.toDateString();
    }
    if (view === "week") {
      const diff = (d.getTime() - now.getTime()) / 86400000;
      return diff >= -1 && diff <= 7;
    }
    return true;
  });

  async function updateApptStatus(id: string, status: string) {
    await fetch(`/api/app/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123524]">
            Appointment Calendar
          </h1>
          <p className="text-xs text-[#55615B]">
            Multi-dentist, multi-chair scheduling with automatic overlap conflict detection.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-[#DDD5C7] bg-white p-0.5 text-xs">
            {(["day", "week", "month"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-full px-3 py-1 capitalize ${
                  view === v ? "bg-[#123524] text-white" : "text-[#55615B]"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
          >
            <Plus className="h-3.5 w-3.5 text-[#B88E3D]" />
            Schedule
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-[#DDD5C7] bg-white p-5 space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-[#123524]">
            New Appointment
          </h2>
          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Patient</label>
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
              <label className="block text-xs font-semibold text-[#123524]">Dentist</label>
              <select
                value={dentistId}
                onChange={(e) => setDentistId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="">Any Available</option>
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Chair</label>
              <select
                value={chairId}
                onChange={(e) => setChairId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                <option value="">Select Chair...</option>
                {chairs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Service</label>
              <select
                value={serviceSlug}
                onChange={(e) => setServiceSlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">Date & Time</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-2.5 py-2 text-xs"
                />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-28 rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-2.5 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123524]">
                Duration (min)
              </label>
              <input
                type="number"
                min={15}
                step={15}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
          >
            Confirm Schedule
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <select
          value={filterDentist}
          onChange={(e) => setFilterDentist(e.target.value)}
          className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
        >
          <option value="">All Dentists</option>
          {dentists.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          {["PENDING_REQUEST", "CONFIRMED", "CHECKED_IN", "IN_CHAIR", "COMPLETED", "CANCELLED", "NO_SHOW"].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] text-[#55615B] border-b border-[#EFE9DD]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date & Time</th>
                <th className="px-4 py-3 font-semibold">Patient</th>
                <th className="px-4 py-3 font-semibold">Service</th>
                <th className="px-4 py-3 font-semibold">Dentist</th>
                <th className="px-4 py-3 font-semibold">Chair</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE3]">
              {visible.map((a) => (
                <tr key={a.id} className="hover:bg-[#FAF7F2]">
                  <td className="px-4 py-3 font-mono">
                    <div className="flex items-center gap-1.5">
                      <CalendarIcon className="h-3.5 w-3.5 text-[#B88E3D]" />
                      {new Date(a.scheduledStart).toLocaleDateString()}{" "}
                      {new Date(a.scheduledStart).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#123524]">
                    {a.patient ? `${a.patient.fullName}` : a.guestName}
                  </td>
                  <td className="px-4 py-3">{a.serviceName}</td>
                  <td className="px-4 py-3">{a.dentist?.fullName || "Unassigned"}</td>
                  <td className="px-4 py-3">{a.chair?.name || "—"}</td>
                  <td className="px-4 py-3">
                    <select
                      value={a.status}
                      onChange={(e) => updateApptStatus(a.id, e.target.value)}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1 text-[11px] font-semibold text-[#0A2540]"
                    >
                      {["PENDING_REQUEST", "CONFIRMED", "CHECKED_IN", "IN_CHAIR", "COMPLETED", "CANCELLED", "NO_SHOW"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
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

