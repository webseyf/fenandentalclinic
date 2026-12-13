"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, UserPlus, CalendarCheck, Mail } from "lucide-react";

interface ApptRow {
  id: string;
  serviceSlug: string;
  serviceName: string;
  scheduledStart: string;
  status: string;
  source: string;
  guestName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
  patient: { id: string; patientCode: string; fullName: string; phone: string } | null;
  dentist: { fullName: string } | null;
  chair: { name: string } | null;
}

interface ContactMsg {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  subject: string | null;
  message: string;
  status: string;
  createdAt: string;
}

export default function ReceptionPage() {
  const [appointments, setAppointments] = useState<ApptRow[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState("");

  // Quick walk-in state
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkName, setWalkName] = useState("");
  const [walkPhone, setWalkPhone] = useState("");
  const [walkService, setWalkService] = useState("Teeth Cleaning");

  async function loadData() {
    setLoading(true);
    const [apptRes, msgRes] = await Promise.all([
      fetch("/api/app/appointments"),
      fetch("/api/app/contact"),
    ]);
    if (apptRes.ok) {
      const data = await apptRes.json();
      setAppointments(data.appointments || []);
    }
    if (msgRes.ok) {
      const mdata = await msgRes.json();
      setMessages(mdata.messages || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, []);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/app/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setFeedback(`Appointment updated to ${status}.`);
    loadData();
  }

  async function confirmAndRegister(req: ApptRow) {
    if (!req.guestName || !req.guestPhone) {
      await updateStatus(req.id, "CONFIRMED");
      return;
    }
    // Try registering patient (or ignore 409 duplicate and still confirm)
    const pRes = await fetch("/api/app/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: req.guestName,
        phone: req.guestPhone,
        email: req.guestEmail,
      }),
    });
    let patientId: string | undefined;
    if (pRes.ok) {
      const pData = await pRes.json();
      patientId = pData.patient?.id;
    } else if (pRes.status === 409) {
      const dupData = await pRes.json();
      patientId = dupData.duplicate?.id;
    }
    await fetch(`/api/app/appointments/${req.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CONFIRMED", patientId }),
    });
    setFeedback(`Confirmed slot and linked ${req.guestName} to patient registry.`);
    loadData();
  }

  async function handleWalkIn(e: React.FormEvent) {
    e.preventDefault();
    const pRes = await fetch("/api/app/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: walkName, phone: walkPhone }),
    });
    let patientId: string | undefined;
    if (pRes.ok) {
      const d = await pRes.json();
      patientId = d.patient?.id;
    } else if (pRes.status === 409) {
      const d = await pRes.json();
      patientId = d.duplicate?.id;
    }
    await fetch("/api/app/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId,
        serviceName: walkService,
        appointmentType: "WALK_IN",
        scheduledStart: new Date().toISOString(),
        status: "CHECKED_IN",
        isWalkIn: true,
      }),
    });
    setWalkName("");
    setWalkPhone("");
    setShowWalkIn(false);
    setFeedback("Walk-in patient registered and checked into waiting queue.");
    loadData();
  }

  async function markMsgRead(id: string, status: string) {
    await fetch("/api/app/contact", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    loadData();
  }

  const pendingWeb = appointments.filter((a) => a.status === "PENDING_REQUEST");
  const waitingQueue = appointments.filter(
    (a) => a.status === "CHECKED_IN" || a.status === "IN_CHAIR" || a.status === "CONFIRMED"
  );

  const filteredQueue = waitingQueue.filter((a) => {
    const name = (a.patient?.fullName || a.guestName || "").toLowerCase();
    const phone = (a.patient?.phone || a.guestPhone || "").toLowerCase();
    return name.includes(search.toLowerCase()) || phone.includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-[#0A2540]">
            Front-Desk Reception Workspace
          </h1>
          <p className="text-xs text-[#475569]">
            Approve online requests, register walk-ins, manage the live waiting queue, and reply to inquiries.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowWalkIn((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0B63CE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094FA6]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Quick Walk-In
          </button>
          <Link
            href="/app/appointments"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0A2540]"
          >
            <CalendarCheck className="h-3.5 w-3.5" />
            Full Calendar
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback("")} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {showWalkIn && (
        <form
          onSubmit={handleWalkIn}
          className="rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-[#0A2540]">Quick Walk-In Check-In</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Patient Full Name"
              value={walkName}
              onChange={(e) => setWalkName(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Phone (+251 9XX XXX XXX)"
              value={walkPhone}
              onChange={(e) => setWalkPhone(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <select
              value={walkService}
              onChange={(e) => setWalkService(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            >
              <option>Teeth Cleaning</option>
              <option>Dental Implants</option>
              <option>Braces & Orthodontics</option>
              <option>Tooth Extraction</option>
              <option>Crowns & Bridges</option>
              <option>Ceramic & Zirconia Restorations</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
          >
            Check In Walk-In Now
          </button>
        </form>
      )}

      {/* Pending Website Requests */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
        <h2 className="text-base font-bold text-[#0A2540]">
          Pending Web & WhatsApp Requests ({pendingWeb.length})
        </h2>
        {pendingWeb.length === 0 ? (
          <p className="mt-2 text-xs text-[#475569]">
            All online booking requests have been processed.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingWeb.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#0A2540]">
                    {req.guestName || req.patient?.fullName}
                  </p>
                  <p className="text-[#475569]">
                    {req.guestPhone || req.patient?.phone} · {req.serviceName}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#475569]">
                    Requested: {new Date(req.scheduledStart).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => confirmAndRegister(req)}
                    className="rounded-lg bg-[#0B63CE] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#094FA6]"
                  >
                    Confirm & Register Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(req.id, "CANCELLED")}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[11px] text-[#475569]"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Queue */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center border-b border-[#E2E8F0] pb-4">
          <h2 className="text-base font-bold text-[#0A2540]">
            Check-In & Waiting Queue ({filteredQueue.length})
          </h2>
          <input
            type="search"
            placeholder="Search patient name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-2 text-xs"
          />
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-[#475569]">Loading queue...</p>
        ) : filteredQueue.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#475569]">No active patients in queue.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {filteredQueue.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#0A2540]">
                      {item.patient?.fullName || item.guestName}
                    </span>
                    <span className="rounded-full bg-[#EAF2FD] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B63CE]">
                      {item.status}
                    </span>
                  </div>
                  <p className="text-[#475569]">
                    {item.serviceName} · {item.dentist?.fullName || "Any Dentist"} ·{" "}
                    {new Date(item.scheduledStart).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {item.status === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(item.id, "CHECKED_IN")}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <Clock className="h-3 w-3" /> Check In
                    </button>
                  )}
                  {item.status === "CHECKED_IN" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(item.id, "IN_CHAIR")}
                      className="rounded-lg bg-[#0B63CE] px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Seat in Chair
                    </button>
                  )}
                  {item.status === "IN_CHAIR" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(item.id, "COMPLETED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Complete Visit
                    </button>
                  )}
                  {item.patient && (
                    <Link
                      href={`/app/patients/${item.patient.id}`}
                      className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[11px] font-medium text-[#0A2540]"
                    >
                      Open Chart
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Public Contact Messages Inbox */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <Mail className="h-4 w-4 text-[#0B63CE]" />
          <h2 className="text-base font-bold text-[#0A2540]">
            Website Contact Inquiries ({messages.filter((m) => m.status === "NEW").length} unread)
          </h2>
        </div>
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#475569]">No contact inquiries yet.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9] text-xs">
            {messages.map((m) => (
              <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold text-[#0A2540]">
                    {m.name} ({m.phone}) {m.subject ? `— ${m.subject}` : ""}
                  </p>
                  <p className="mt-0.5 text-[#475569]">{m.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded-full bg-[#F7F9FC] border border-[#E2E8F0] px-2.5 py-0.5 text-[10px] font-semibold">
                    {m.status}
                  </span>
                  {m.status === "NEW" && (
                    <button
                      type="button"
                      onClick={() => markMsgRead(m.id, "REPLIED")}
                      className="rounded-lg bg-[#0A2540] px-2.5 py-1 text-[11px] text-white"
                    >
                      Mark Handled
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
