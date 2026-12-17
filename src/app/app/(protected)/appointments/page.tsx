"use client";

import React, { useEffect, useState } from "react";
import { Calendar as CalendarIcon, Clock, MessageCircle, Plus, Search } from "lucide-react";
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

interface Appointment {
  id: string;
  bookingRef: string | null;
  serviceName: string;
  appointmentType: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
  source: string;
  guestName: string | null;
  guestPhone: string | null;
  patient: { id: string; patientCode: string; fullName: string; phone: string } | null;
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

const STATUSES = [
  "PENDING_REQUEST",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_CHAIR",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
  "WAITLIST",
];

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [dentists, setDentists] = useState<SelectOption[]>([]);
  const [chairs, setChairs] = useState<SelectOption[]>([]);
  const [services, setServices] = useState<SelectOption[]>([]);
  const [patients, setPatients] = useState<SelectOption[]>([]);
  const [view, setView] = useState<"day" | "week" | "month" | "all">("week");
  const [filterDentist, setFilterDentist] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [patientId, setPatientId] = useState("");
  const [dentistId, setDentistId] = useState("");
  const [chairId, setChairId] = useState("");
  const [serviceSlug, setServiceSlug] = useState("teeth-cleaning");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("09:30");
  const [durationMin, setDurationMin] = useState(30);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedTime, setReschedTime] = useState("");
  const [reschedDentistId, setReschedDentistId] = useState("");
  const [reschedChairId, setReschedChairId] = useState("");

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
    queueMicrotask(() => {
      void loadAll();
    });
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setAlert(null);
    const svc = services.find((s) => s.slug === serviceSlug);
    try {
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
        throw new Error(data.error || "Unable to schedule appointment");
      }
      setShowForm(false);
      setAlert({ type: "success", message: "Appointment scheduled successfully." });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Scheduling failed",
      });
    } finally {
      setSaving(false);
    }
  }

  async function updateApptStatus(id: string, status: string) {
    setAlert(null);
    const res = await fetch(`/api/app/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Update failed" });
      return;
    }
    loadAll();
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const origDur =
      new Date(rescheduleTarget.scheduledEnd).getTime() -
      new Date(rescheduleTarget.scheduledStart).getTime();
    const start = new Date(`${reschedDate}T${reschedTime}:00`);
    const end = new Date(start.getTime() + Math.max(15 * 60000, origDur));

    const res = await fetch(`/api/app/appointments/${rescheduleTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString(),
        dentistId: reschedDentistId || null,
        chairId: reschedChairId || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Conflict detected" });
      return;
    }
    setRescheduleTarget(null);
    setAlert({ type: "success", message: "Appointment rescheduled cleanly." });
    loadAll();
  }

  async function sendWhatsAppReminder(a: Appointment) {
    const phone = a.patient?.phone || a.guestPhone;
    const name = a.patient?.fullName || a.guestName || "Patient";
    if (!phone) {
      setAlert({ type: "error", message: "No phone number recorded for this patient." });
      return;
    }
    const when = new Date(a.scheduledStart).toLocaleString();
    const msg = `Hello ${name}, reminder from Fenan Dental Clinic (Goro Adebabay): Your ${a.serviceName} appointment is scheduled for ${when}. Please reply or call +251 912 819 999 if you need changes.`;
    await fetch("/api/app/communications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: a.patient?.id,
        appointmentId: a.id,
        channel: "WHATSAPP",
        recipient: phone,
        subject: "Appointment Reminder",
        message: msg,
        status: "SENT",
      }),
    });
    const cleanNum = phone.replace(/[^\d]/g, "");
    window.open(
      `https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setAlert({ type: "success", message: `Logged WhatsApp reminder for ${name}.` });
  }

  const now = new Date();
  const visible = appointments.filter((a) => {
    if (filterDentist && a.dentist?.id !== filterDentist) return false;
    if (filterStatus && a.status !== filterStatus) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const name = (a.patient?.fullName || a.guestName || "").toLowerCase();
      if (!name.includes(q) && !a.serviceName.toLowerCase().includes(q)) return false;
    }
    const d = new Date(a.scheduledStart);
    if (view === "day") return d.toDateString() === now.toDateString();
    if (view === "week") {
      const diff = (d.getTime() - now.getTime()) / 86400000;
      return diff >= -1 && diff <= 7;
    }
    if (view === "month") {
      const diff = (d.getTime() - now.getTime()) / 86400000;
      return diff >= -7 && diff <= 31;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointment Calendar & Scheduling"
        subtitle="Multi-dentist, multi-chair scheduling with automatic overlap conflict detection and WhatsApp reminders."
        actions={
          <>
            <div className="flex rounded-xl border border-[#CBD5E1] bg-white p-0.5 text-xs">
              {(["day", "week", "month", "all"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`rounded-lg px-3 py-1.5 font-semibold capitalize cursor-pointer transition-colors ${
                    view === v ? "bg-[#0B63CE] text-white" : "text-[#475569] hover:text-[#0A2540]"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4" /> New Appointment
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

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Schedule Clinic Appointment"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Patient *</label>
              <SearchableSelect
                value={patientId}
                onChange={setPatientId}
                options={patients.map((p) => ({
                  value: p.id,
                  label: p.fullName || "",
                  sublabel: p.patientCode,
                }))}
                placeholder="Search or select patient..."
                searchPlaceholder="Type patient name or code..."
              />
            </div>
            <div>
              <label className={labelClass}>Dental Service</label>
              <select
                value={serviceSlug}
                onChange={(e) => {
                  setServiceSlug(e.target.value);
                  const found = services.find((s) => s.slug === e.target.value);
                  if (found?.defaultDurationMin) setDurationMin(found.defaultDurationMin);
                }}
                className={inputClass}
              >
                {services.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.nameEn} ({s.defaultDurationMin || 30} min)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Dentist</label>
              <select
                value={dentistId}
                onChange={(e) => setDentistId(e.target.value)}
                className={inputClass}
              >
                <option value="">Any Available Dentist</option>
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Treatment Chair</label>
              <select
                value={chairId}
                onChange={(e) => setChairId(e.target.value)}
                className={inputClass}
              >
                <option value="">Auto / Any Chair</option>
                {chairs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Date & Time *</label>
              <div className="flex gap-2">
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Duration (min)</label>
              <input
                type="number"
                min={10}
                step={5}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Confirm Appointment
            </Button>
          </div>
        </form>
      </Modal>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3 text-sm">
        <div className="flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2">
          <Search className="h-4 w-4 text-[#475569]" />
          <input
            type="search"
            placeholder="Search patient or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent focus:outline-none"
          />
        </div>
        <select
          value={filterDentist}
          onChange={(e) => setFilterDentist(e.target.value)}
          className={inputClass}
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
          className={inputClass}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<CalendarIcon className="h-5 w-5" />}
          title="No appointments in selected view"
          description="Switch date range or schedule a new patient appointment."
        />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Dentist</th>
                  <th className="px-4 py-3 font-semibold">Chair</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {visible.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F7F9FC]">
                    <td className="px-4 py-3 font-mono">
                      <div className="flex items-center gap-1.5 text-[#0A2540]">
                        <CalendarIcon className="h-3.5 w-3.5 text-[#0B63CE]" />
                        {new Date(a.scheduledStart).toLocaleDateString()}{" "}
                        {new Date(a.scheduledStart).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      {a.bookingRef && (
                        <Badge tone="neutral" className="mt-1">
                          {a.bookingRef}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A2540]">
                      {a.patient ? `${a.patient.fullName}` : a.guestName}
                    </td>
                    <td className="px-4 py-3">{a.serviceName}</td>
                    <td className="px-4 py-3">{a.dentist?.fullName || "Unassigned"}</td>
                    <td className="px-4 py-3">{a.chair?.name || "—"}</td>
                    <td className="px-4 py-3">
                      <select
                        value={a.status}
                        onChange={(e) => updateApptStatus(a.id, e.target.value)}
                        className="rounded-lg border border-[#CBD5E1] bg-[#F7F9FC] px-2.5 py-1.5 text-xs font-semibold text-[#0A2540]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setRescheduleTarget(a);
                          const d = new Date(a.scheduledStart);
                          setReschedDate(d.toISOString().slice(0, 10));
                          setReschedTime(d.toTimeString().slice(0, 5));
                          setReschedDentistId(a.dentist?.id || "");
                          setReschedChairId(a.chair?.id || "");
                        }}
                      >
                        <Clock className="h-3 w-3" /> Reschedule
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => sendWhatsAppReminder(a)}
                        title="Send WhatsApp Reminder"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={`Reschedule: ${rescheduleTarget?.patient?.fullName || rescheduleTarget?.guestName || ""}`}
      >
        <form onSubmit={handleReschedule} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>New Date *</label>
              <input
                type="date"
                required
                value={reschedDate}
                onChange={(e) => setReschedDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>New Time *</label>
              <input
                type="time"
                required
                value={reschedTime}
                onChange={(e) => setReschedTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Dentist</label>
              <select
                value={reschedDentistId}
                onChange={(e) => setReschedDentistId(e.target.value)}
                className={inputClass}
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
              <label className={labelClass}>Chair</label>
              <select
                value={reschedChairId}
                onChange={(e) => setReschedChairId(e.target.value)}
                className={inputClass}
              >
                <option value="">Unassigned</option>
                {chairs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Reschedule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
