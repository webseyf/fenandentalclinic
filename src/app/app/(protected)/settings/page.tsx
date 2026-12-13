"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  Building2,
  Calendar,
  ExternalLink,
  Globe,
  HardDriveDownload,
  Layers,
  Plus,
  Save,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  PageHeader,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";

interface ClinicSettingData {
  clinicName: string;
  tagline: string;
  logoUrl: string | null;
  phone: string;
  email: string;
  websiteUrl: string;
  address: string;
  workingHours: string;
  workingHoursJson: string | null;
  currency: string;
  timezone: string;
  defaultSlotMinutes: number;
  bookingWindowDays: number;
  autoConfirmOnlineBookings: boolean;
  allowSameDayBooking: boolean;
  cancellationNoticeHours: number;
  paymentMethods: string;
  invoicePrefix: string;
  receiptPrefix: string;
  taxRatePercent: number;
  taxLabel: string | null;
  receiptFooterText: string | null;
  maxStaffDiscountPercent: number;
  requireApprovalForRefunds: boolean;
  requireApprovalForExpenses: boolean;
  minPasswordLength: number;
  sessionTimeoutHours: number;
  maxLoginAttempts: number;
  notifyOnOnlineBooking: boolean;
  notifyOnFeedback: boolean;
  notifyOnLowStock: boolean;
  notifyOnDelayedLab: boolean;
  reminderLeadHours: number;
  onlineBookingEnabled: boolean;
  feedbackEnabled: boolean;
  showTestimonialsOnHome: boolean;
  publicAnnouncement: string | null;
}

interface ChairRow {
  id: string;
  name: string;
  room: string;
  notes: string | null;
  isActive: boolean;
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  actorRole: string;
  ipAddress: string | null;
  createdAt: string;
  actor: { fullName: string } | null;
}

interface FinAuditRow {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  referenceNumber: string | null;
  amountEtb: number | null;
  createdAt: string;
}

interface SystemInfo {
  nodeVersion: string;
  platform: string;
  uptimeSec: number;
  env: string;
  dbHealth: { connected: boolean; latencyMs: number; error?: string };
  memoryMb: { rss: number; heapUsed: number; heapTotal: number };
  errorLogs: string[];
}

type SettingsSection =
  | "general"
  | "appointments"
  | "financial"
  | "security"
  | "services"
  | "notifications"
  | "backups"
  | "website"
  | "system";

const DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export default function SettingsCenterPage() {
  const [section, setSection] = useState<SettingsSection>("general");
  const [settings, setSettings] = useState<ClinicSettingData | null>(null);
  const [hoursMap, setHoursMap] = useState<
    Record<string, { open: string; close: string; closed: boolean }>
  >({});
  const [chairs, setChairs] = useState<ChairRow[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditRow[]>([]);
  const [finLogs, setFinLogs] = useState<FinAuditRow[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [chairName, setChairName] = useState("");
  const [chairRoom, setChairRoom] = useState("");

  async function loadSettings() {
    const res = await fetch("/api/app/settings");
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      if (data.settings?.workingHoursJson) {
        try {
          setHoursMap(JSON.parse(data.settings.workingHoursJson));
        } catch {
          setHoursMap({});
        }
      }
      setChairs(data.chairs || []);
      setAuditEvents(data.auditEvents || []);
      setFinLogs(data.financialAuditLogs || []);
      setSystemInfo(data.systemInfo || null);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadSettings();
    });
  }, []);

  async function saveSection(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          workingHoursJson: JSON.stringify(hoursMap),
          section,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      setSettings(data.settings);
      setAlert({ type: "success", message: "Settings saved successfully." });
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save settings",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("logo", file);
    const res = await fetch("/api/app/settings", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setSettings((prev) => (prev ? { ...prev, logoUrl: data.logoUrl } : prev));
      setAlert({ type: "success", message: "Clinic logo updated." });
    } else {
      setAlert({ type: "error", message: data.error || "Logo upload failed." });
    }
  }

  async function handleAddChair(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "chair", name: chairName, room: chairRoom }),
    });
    if (res.ok) {
      setChairName("");
      setChairRoom("");
      loadSettings();
    }
  }

  async function toggleChair(c: ChairRow) {
    await fetch("/api/app/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "chair", id: c.id, isActive: !c.isActive }),
    });
    loadSettings();
  }

  if (!settings) {
    return <p className="p-8 text-xs text-[#475569]">Loading Settings Center...</p>;
  }

  const navItems: { key: SettingsSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "general", label: "General Clinic", icon: Building2 },
    { key: "appointments", label: "Appointments & Chairs", icon: Calendar },
    { key: "financial", label: "Financial & Tax", icon: Wallet },
    { key: "security", label: "User & Security", icon: Users },
    { key: "services", label: "Services Catalogue", icon: Layers },
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "backups", label: "Backup & Restore", icon: HardDriveDownload },
    { key: "website", label: "Public Website", icon: Globe },
    { key: "system", label: "System Health & Logs", icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clinic Settings Center"
        subtitle="Centralized administration for clinic profile, booking rules, financial controls, security policies, website, and system health."
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Section Navigation */}
        <aside className="lg:col-span-3 space-y-1 rounded-2xl border border-[#E2E8F0] bg-white p-3 h-fit">
          {navItems.map((it) => {
            const Icon = it.icon;
            const active = section === it.key;
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => setSection(it.key)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0B63CE] text-white"
                    : "text-[#475569] hover:bg-[#F7F9FC] hover:text-[#0A2540]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{it.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Section Content */}
        <div className="lg:col-span-9 space-y-6">
          {section === "general" && (
            <form
              onSubmit={saveSection}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5 text-xs"
            >
              <h2 className="text-lg font-bold text-[#0A2540]">General Clinic Profile</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Clinic Name</label>
                  <input
                    type="text"
                    value={settings.clinicName}
                    onChange={(e) => setSettings({ ...settings, clinicName: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Clinic Tagline</label>
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Primary Phone</label>
                  <input
                    type="text"
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Official Email</label>
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Website URL</label>
                  <input
                    type="url"
                    value={settings.websiteUrl}
                    onChange={(e) => setSettings({ ...settings, websiteUrl: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Currency & Timezone</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={settings.currency}
                      onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={settings.timezone}
                      onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Clinic Address</label>
                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Display Working Hours Summary</label>
                  <input
                    type="text"
                    value={settings.workingHours}
                    onChange={(e) => setSettings({ ...settings, workingHours: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Clinic Logo (for receipts, invoices & reports)</label>
                  <div className="flex items-center gap-4">
                    {settings.logoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={settings.logoUrl}
                        alt="Clinic logo"
                        className="h-12 w-12 rounded-xl border border-[#E2E8F0] object-contain p-1"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
              <Button type="submit" loading={saving}>
                <Save className="h-3.5 w-3.5" /> Save General Settings
              </Button>
            </form>
          )}

          {section === "appointments" && (
            <div className="space-y-6">
              <form
                onSubmit={saveSection}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5 text-xs"
              >
                <h2 className="text-lg font-bold text-[#0A2540]">
                  Appointment & Booking Rules
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>Default Slot Duration (min)</label>
                    <input
                      type="number"
                      min={10}
                      step={5}
                      value={settings.defaultSlotMinutes}
                      onChange={(e) =>
                        setSettings({ ...settings, defaultSlotMinutes: Number(e.target.value) })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Booking Window (days ahead)</label>
                    <input
                      type="number"
                      min={1}
                      value={settings.bookingWindowDays}
                      onChange={(e) =>
                        setSettings({ ...settings, bookingWindowDays: Number(e.target.value) })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Cancellation Notice (hours)</label>
                    <input
                      type="number"
                      min={0}
                      value={settings.cancellationNoticeHours}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          cancellationNoticeHours: Number(e.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={settings.allowSameDayBooking}
                      onChange={(e) =>
                        setSettings({ ...settings, allowSameDayBooking: e.target.checked })
                      }
                    />
                    Allow same-day online bookings
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={settings.autoConfirmOnlineBookings}
                      onChange={(e) =>
                        setSettings({ ...settings, autoConfirmOnlineBookings: e.target.checked })
                      }
                    />
                    Auto-confirm online bookings (otherwise Pending Reception Review)
                  </label>
                </div>

                <div className="space-y-2">
                  <p className="font-bold text-[#0A2540]">Weekly Clinic Hours (Used for Online Availability)</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {DAYS.map((day) => {
                      const cfg = hoursMap[day] || {
                        open: "08:30",
                        close: "18:00",
                        closed: day === "sunday",
                      };
                      return (
                        <div
                          key={day}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2"
                        >
                          <span className="capitalize font-semibold w-24">{day}</span>
                          <input
                            type="time"
                            disabled={cfg.closed}
                            value={cfg.open}
                            onChange={(e) =>
                              setHoursMap({ ...hoursMap, [day]: { ...cfg, open: e.target.value } })
                            }
                            className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-[11px]"
                          />
                          <input
                            type="time"
                            disabled={cfg.closed}
                            value={cfg.close}
                            onChange={(e) =>
                              setHoursMap({ ...hoursMap, [day]: { ...cfg, close: e.target.value } })
                            }
                            className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-[11px]"
                          />
                          <label className="flex items-center gap-1 cursor-pointer text-[11px]">
                            <input
                              type="checkbox"
                              checked={cfg.closed}
                              onChange={(e) =>
                                setHoursMap({
                                  ...hoursMap,
                                  [day]: { ...cfg, closed: e.target.checked },
                                })
                              }
                            />
                            Closed
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <Button type="submit" loading={saving}>
                  <Save className="h-3.5 w-3.5" /> Save Appointment Settings
                </Button>
              </form>

              {/* Treatment Chairs Management */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs">
                <h2 className="text-lg font-bold text-[#0A2540]">Treatment Chairs & Suites</h2>
                <form onSubmit={handleAddChair} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Chair Name (e.g., Chair 4 — Surgery)"
                    value={chairName}
                    onChange={(e) => setChairName(e.target.value)}
                    className="flex-1 min-w-48 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Suite / Room"
                    value={chairRoom}
                    onChange={(e) => setChairRoom(e.target.value)}
                    className="w-40 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2"
                  />
                  <Button type="submit">
                    <Plus className="h-3.5 w-3.5" /> Add Chair
                  </Button>
                </form>
                <div className="divide-y divide-[#F1F5F9]">
                  {chairs.map((c) => (
                    <div key={c.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-[#0A2540]">{c.name}</p>
                        <p className="text-[#475569]">{c.room}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => toggleChair(c)}
                      >
                        {c.isActive ? "Active (Disable)" : "Disabled (Enable)"}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === "financial" && (
            <form
              onSubmit={saveSection}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5 text-xs"
            >
              <h2 className="text-lg font-bold text-[#0A2540]">Financial, Invoice & Tax Controls</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Invoice Number Prefix</label>
                  <input
                    type="text"
                    value={settings.invoicePrefix}
                    onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Receipt Number Prefix</label>
                  <input
                    type="text"
                    value={settings.receiptPrefix}
                    onChange={(e) => setSettings({ ...settings, receiptPrefix: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tax Rate (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={settings.taxRatePercent}
                    onChange={(e) =>
                      setSettings({ ...settings, taxRatePercent: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tax Label (e.g., VAT 15%)</label>
                  <input
                    type="text"
                    value={settings.taxLabel || ""}
                    onChange={(e) => setSettings({ ...settings, taxLabel: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Max Front-Desk Discount (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={settings.maxStaffDiscountPercent}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        maxStaffDiscountPercent: Number(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Accepted Payment Methods</label>
                  <input
                    type="text"
                    value={settings.paymentMethods}
                    onChange={(e) => setSettings({ ...settings, paymentMethods: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Receipt Footer Text</label>
                  <textarea
                    rows={2}
                    value={settings.receiptFooterText || ""}
                    onChange={(e) =>
                      setSettings({ ...settings, receiptFooterText: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={settings.requireApprovalForExpenses}
                    onChange={(e) =>
                      setSettings({ ...settings, requireApprovalForExpenses: e.target.checked })
                    }
                  />
                  Require Accountant/Manager approval for non-privileged expenses
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={settings.requireApprovalForRefunds}
                    onChange={(e) =>
                      setSettings({ ...settings, requireApprovalForRefunds: e.target.checked })
                    }
                  />
                  Enforce strict refund permission checks
                </label>
              </div>

              <Button type="submit" loading={saving}>
                <Save className="h-3.5 w-3.5" /> Save Financial Settings
              </Button>
            </form>
          )}

          {section === "security" && (
            <form
              onSubmit={saveSection}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5 text-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0A2540]">Password & Session Security</h2>
                <Link
                  href="/app/staff"
                  className="inline-flex items-center gap-1 font-semibold text-[#0B63CE] hover:underline"
                >
                  Open Staff & Role Matrix <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>Min Password Length</label>
                  <input
                    type="number"
                    min={8}
                    max={32}
                    value={settings.minPasswordLength}
                    onChange={(e) =>
                      setSettings({ ...settings, minPasswordLength: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Session Timeout (hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={settings.sessionTimeoutHours}
                    onChange={(e) =>
                      setSettings({ ...settings, sessionTimeoutHours: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Max Failed Login Attempts</label>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={settings.maxLoginAttempts}
                    onChange={(e) =>
                      setSettings({ ...settings, maxLoginAttempts: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
              <Button type="submit" loading={saving}>
                <Save className="h-3.5 w-3.5" /> Save Security Policy
              </Button>
            </form>
          )}

          {section === "services" && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs">
              <h2 className="text-lg font-bold text-[#0A2540]">Dental Service Management</h2>
              <p className="text-[#475569]">
                Service categories, subcategories, ETB pricing, durations, eligible dentists, and
                historical price audit logs are managed in the dedicated Service Management workspace.
              </p>
              <Link
                href="/app/services"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B63CE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#094FA6]"
              >
                <Layers className="h-4 w-4" /> Open Service Management
              </Link>
            </div>
          )}

          {section === "notifications" && (
            <form
              onSubmit={saveSection}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs"
            >
              <h2 className="text-lg font-bold text-[#0A2540]">Workspace Alerts & Reminders</h2>
              <div className="space-y-2.5">
                {[
                  { key: "notifyOnOnlineBooking", label: "Alert reception on new public online bookings" },
                  { key: "notifyOnFeedback", label: "Alert managers on new patient feedback submissions" },
                  { key: "notifyOnLowStock", label: "Alert on low inventory & expiring supplies" },
                  { key: "notifyOnDelayedLab", label: "Alert on delayed dental laboratory cases" },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={Boolean(settings[item.key as keyof ClinicSettingData])}
                      onChange={(e) =>
                        setSettings({ ...settings, [item.key]: e.target.checked })
                      }
                    />
                    {item.label}
                  </label>
                ))}
              </div>
              <div className="max-w-xs">
                <label className={labelClass}>Appointment Reminder Lead Time (hours)</label>
                <input
                  type="number"
                  min={1}
                  value={settings.reminderLeadHours}
                  onChange={(e) =>
                    setSettings({ ...settings, reminderLeadHours: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </div>
              <Button type="submit" loading={saving}>
                <Save className="h-3.5 w-3.5" /> Save Notification Settings
              </Button>
            </form>
          )}

          {section === "backups" && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs">
              <h2 className="text-lg font-bold text-[#0A2540]">Full System Backup & Google Drive</h2>
              <p className="text-[#475569]">
                Create full database + clinical files backups, configure Google Drive OAuth uploads,
                manage automated schedules, and perform validated restorations from the Backup Center.
              </p>
              <Link
                href="/app/backups"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B63CE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#094FA6]"
              >
                <HardDriveDownload className="h-4 w-4" /> Open Backup & Restore Center
              </Link>
            </div>
          )}

          {section === "website" && (
            <form
              onSubmit={saveSection}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-xs"
            >
              <h2 className="text-lg font-bold text-[#0A2540]">Public Website & Portal Controls</h2>
              <div className="space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={settings.onlineBookingEnabled}
                    onChange={(e) =>
                      setSettings({ ...settings, onlineBookingEnabled: e.target.checked })
                    }
                  />
                  Enable Public Online Appointment Booking (/book)
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={settings.feedbackEnabled}
                    onChange={(e) =>
                      setSettings({ ...settings, feedbackEnabled: e.target.checked })
                    }
                  />
                  Enable Public Patient Feedback QR Page (/feedback)
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={settings.showTestimonialsOnHome}
                    onChange={(e) =>
                      setSettings({ ...settings, showTestimonialsOnHome: e.target.checked })
                    }
                  />
                  Display Approved Testimonials on Clinic Homepage
                </label>
              </div>
              <div>
                <label className={labelClass}>Public Website Notice / Holiday Announcement (Optional)</label>
                <textarea
                  rows={2}
                  value={settings.publicAnnouncement || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, publicAnnouncement: e.target.value })
                  }
                  placeholder="e.g., Open Monday–Saturday 8:30 AM – 6:00 PM."
                  className={inputClass}
                />
              </div>
              <Button type="submit" loading={saving}>
                <Save className="h-3.5 w-3.5" /> Save Website Settings
              </Button>
            </form>
          )}

          {section === "system" && (
            <div className="space-y-6 text-xs">
              {systemInfo && (
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#0A2540]">
                      System Health & Runtime Diagnostics
                    </h2>
                    <Badge tone={systemInfo.dbHealth.connected ? "green" : "red"}>
                      {systemInfo.dbHealth.connected
                        ? `Database Connected (${systemInfo.dbHealth.latencyMs} ms)`
                        : "Database Offline"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
                      <p className="text-[#475569]">Node Runtime</p>
                      <p className="font-mono font-bold text-[#0A2540]">{systemInfo.nodeVersion}</p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
                      <p className="text-[#475569]">Environment</p>
                      <p className="font-mono font-bold text-[#0A2540]">{systemInfo.env}</p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
                      <p className="text-[#475569]">Process Uptime</p>
                      <p className="font-mono font-bold text-[#0A2540]">{systemInfo.uptimeSec}s</p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
                      <p className="text-[#475569]">Memory (RSS / Heap)</p>
                      <p className="font-mono font-bold text-[#0A2540]">
                        {systemInfo.memoryMb.rss} / {systemInfo.memoryMb.heapUsed} MB
                      </p>
                    </div>
                  </div>
                  {systemInfo.errorLogs.length > 0 && (
                    <div>
                      <p className="font-bold text-[#0A2540] mb-1.5">Recent Server Error Log</p>
                      <pre className="max-h-40 overflow-y-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-slate-200">
                        {systemInfo.errorLogs.join("\n")}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#0B63CE]" />
                  <h2 className="text-base font-bold text-[#0A2540]">
                    Security Audit Trail (Latest 60)
                  </h2>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-[#F1F5F9]">
                  {auditEvents.map((ev) => (
                    <div key={ev.id} className="flex justify-between py-2">
                      <div>
                        <span className="font-semibold text-[#0A2540]">{ev.action}</span> ·{" "}
                        {ev.entityType} · {ev.actor?.fullName || ev.actorRole}
                        {ev.ipAddress ? ` (${ev.ipAddress})` : ""}
                      </div>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0A2540]">
                  Immutable Financial Audit Log (Latest 40)
                </h2>
                <div className="max-h-64 overflow-y-auto divide-y divide-[#F1F5F9]">
                  {finLogs.map((fl) => (
                    <div key={fl.id} className="flex justify-between py-2">
                      <div>
                        <span className="font-semibold text-[#0A2540]">{fl.action}</span> ·{" "}
                        {fl.referenceNumber || fl.entityType} · {fl.actorName} ({fl.actorRole})
                        {fl.amountEtb !== null ? ` · ETB ${fl.amountEtb.toLocaleString()}` : ""}
                      </div>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {new Date(fl.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
