"use client";

import React, { useEffect, useState } from "react";
import { Save, ShieldCheck } from "lucide-react";

interface ClinicSetting {
  clinicName: string;
  phone: string;
  email: string;
  address: string;
  workingHours: string;
  defaultSlotMinutes: number;
  paymentMethods: string;
}

interface ServiceItem {
  id: string;
  nameEn: string;
  defaultPriceEtb: number;
  defaultDurationMin: number;
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  actorRole: string;
  createdAt: string;
  actor: { fullName: string } | null;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<ClinicSetting | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditRow[]>([]);
  const [saved, setSaved] = useState(false);

  async function loadSettings() {
    const res = await fetch("/api/app/settings");
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      setServices(data.services || []);
      setAuditEvents(data.auditEvents || []);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function saveClinicSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/app/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  }

  async function updatePrice(serviceId: string, defaultPriceEtb: number, defaultDurationMin: number) {
    await fetch("/api/app/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId, defaultPriceEtb, defaultDurationMin }),
    });
    loadSettings();
  }

  if (!settings) return <p className="p-6 text-xs text-[#55615B]">Loading settings...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#123524]">
          Clinic Settings, Catalogue & Audit Trail
        </h1>
        <p className="text-xs text-[#55615B]">
          Configure clinic profile, working hours, service prices (ETB), and inspect security audit logs.
        </p>
      </div>

      <form
        onSubmit={saveClinicSettings}
        className="rounded-2xl border border-[#DDD5C7] bg-white p-5 space-y-4"
      >
        <h2 className="font-serif text-xl font-semibold text-[#123524]">Clinic Information</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block font-semibold text-[#123524]">Clinic Name</label>
            <input
              type="text"
              value={settings.clinicName}
              onChange={(e) => setSettings({ ...settings, clinicName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#123524]">Phone</label>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#123524]">Address</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#123524]">Working Hours</label>
            <input
              type="text"
              value={settings.workingHours}
              onChange={(e) => setSettings({ ...settings, workingHours: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-3 py-2"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#123524] px-5 py-2 text-xs font-medium text-white"
          >
            <Save className="h-3.5 w-3.5 text-[#B88E3D]" /> Save Settings
          </button>
          {saved && <span className="text-xs font-medium text-emerald-700">Saved!</span>}
        </div>
      </form>

      <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5 space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#123524]">
          Service Price Catalogue (ETB)
        </h2>
        <div className="divide-y divide-[#F0ECE3] text-xs">
          {services.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span className="font-semibold text-[#123524]">{s.nameEn}</span>
              <div className="flex items-center gap-2">
                <span className="text-[#55615B]">ETB</span>
                <input
                  type="number"
                  defaultValue={s.defaultPriceEtb}
                  onBlur={(e) =>
                    updatePrice(s.id, Number(e.target.value), s.defaultDurationMin)
                  }
                  className="w-28 rounded-lg border border-[#DDD5C7] bg-[#FAF7F2] px-2.5 py-1 font-mono"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#123524]" />
          <h2 className="font-serif text-xl font-semibold text-[#123524]">
            Security Audit Trail (Latest 40 Events)
          </h2>
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-[#F0ECE3] text-xs">
          {auditEvents.map((ev) => (
            <div key={ev.id} className="flex justify-between py-2">
              <div>
                <span className="font-semibold text-[#123524]">{ev.action}</span> ·{" "}
                {ev.entityType} · {ev.actor?.fullName || ev.actorRole}
              </div>
              <span className="font-mono text-[11px] text-[#55615B]">
                {new Date(ev.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

