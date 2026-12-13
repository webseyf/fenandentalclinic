"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Printer,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { Badge, Button, PageHeader, inputClass } from "@/components/ui/ClinicUI";
import { downloadReportPdf } from "@/lib/pdf-export";

interface ReportsPayload {
  period: { from: string; to: string };
  clinicName: string;
  dentists: { id: string; fullName: string }[];
  financial: {
    totalInvoicedEtb: number;
    grossCollectedEtb: number;
    totalRefundsEtb: number;
    netCollectedEtb: number;
    totalOutstandingEtb: number;
    totalApprovedExpensesEtb: number;
    netCashOperatingBalanceEtb: number;
    paymentMethodBreakdown: { label: string; amountEtb: number }[];
    revenueByService: { label: string; amountEtb: number }[];
    revenueByDentist: { label: string; amountEtb: number }[];
    expensesByCategory: { label: string; amountEtb: number }[];
    dailyRevenueTrend: { date: string; amountEtb: number }[];
    monthlyRevenueTrend: { month: string; amountEtb: number }[];
    outstandingInvoices: {
      invoiceNumber: string;
      patientName: string;
      patientCode: string;
      totalEtb: number;
      paidEtb: number;
      balanceEtb: number;
      status: string;
    }[];
    recentPayments: {
      receiptNumber: string;
      invoiceNumber: string;
      patientName: string;
      method: string;
      amountEtb: number;
      isRefund: boolean;
      isReversal: boolean;
      paidAt: string;
    }[];
    closings: {
      closingNumber: string;
      closingDate: string;
      expectedClosingEtb: number;
      actualCountedEtb: number;
      varianceEtb: number;
      closedBy: string;
    }[];
  };
  patients: {
    totalRegistered: number;
    newInPeriod: number;
    returningInPeriod: number;
    inactiveOver180Days: number;
    byGender: { label: string; count: number }[];
    byAgeGroup: { label: string; count: number }[];
    registrationTrend: { month: string; count: number }[];
  };
  appointments: {
    total: number;
    completed: number;
    cancelled: number;
    noShow: number;
    upcoming: number;
    completionRatePct: number;
    byStatus: { label: string; count: number }[];
    byDentist: { label: string; count: number }[];
    byService: { label: string; count: number }[];
    trend: { date: string; count: number }[];
  };
  treatments: {
    totalPlans: number;
    pendingPlans: number;
    completedPlans: number;
    plansByStatus: { label: string; count: number }[];
    topProcedures: { procedure: string; count: number; revenueEtb: number }[];
  };
  staff: {
    id: string;
    fullName: string;
    specialty: string | null;
    totalAppointments: number;
    completedAppointments: number;
    visitsFinalized: number;
    treatmentPlansCreated: number;
    billedEtb: number;
    collectedEtb: number;
  }[];
  laboratory: {
    totalCases: number;
    pendingCases: number;
    completedCases: number;
    delayedCases: number;
    totalEstimatedCostEtb: number;
    totalActualCostEtb: number;
    totalPaidEtb: number;
    outstandingCostEtb: number;
    avgTurnaroundDays: number;
    byType: { label: string; count: number }[];
    byLaboratory: { label: string; count: number; costEtb: number }[];
  };
}

const fmtEtb = (n: number) =>
  `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function BarList({
  title,
  items,
  valueFormatter,
}: {
  title: string;
  items: { label: string; value: number }[];
  valueFormatter: (v: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs">
      <h3 className="text-sm font-bold text-[#0A2540]">{title}</h3>
      {items.length === 0 ? (
        <p className="text-[#64748B]">No data in selected period.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((it) => (
            <div key={it.label} className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-[#0F172A] truncate pr-2">{it.label}</span>
                <span className="font-mono font-semibold text-[#0A2540] shrink-0">
                  {valueFormatter(it.value)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0B63CE]"
                  style={{ width: `${Math.max(3, Math.round((it.value / max) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ReportsAnalyticsPage() {
  const [tab, setTab] = useState<
    "financial" | "patients" | "appointments" | "treatments" | "staff" | "laboratory"
  >("financial");
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [dentistId, setDentistId] = useState("");
  const [data, setData] = useState<ReportsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadReports() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ from, to });
      if (dentistId) params.set("dentistId", dentistId);
      const res = await fetch(`/api/app/reports?${params.toString()}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadReports();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, dentistId]);

  function handleExportPdf() {
    if (!data) return;
    if (tab === "financial") {
      downloadReportPdf({
        clinicName: data.clinicName,
        title: "Financial Analytics Report",
        periodLabel: `${from} to ${to}`,
        summaryRows: [
          ["Total Invoiced (Billed)", fmtEtb(data.financial.totalInvoicedEtb)],
          ["Net Payments Collected", fmtEtb(data.financial.netCollectedEtb)],
          ["Outstanding Balances", fmtEtb(data.financial.totalOutstandingEtb)],
          ["Approved Operating Expenses", fmtEtb(data.financial.totalApprovedExpensesEtb)],
          ["Net Cash Operating Balance", fmtEtb(data.financial.netCashOperatingBalanceEtb)],
        ],
        tableHead: ["Invoice #", "Patient", "Total", "Paid", "Balance", "Status"],
        tableRows: data.financial.outstandingInvoices.map((i) => [
          i.invoiceNumber,
          `${i.patientCode} ${i.patientName}`,
          fmtEtb(i.totalEtb),
          fmtEtb(i.paidEtb),
          fmtEtb(i.balanceEtb),
          i.status,
        ]),
        filename: `fenan-financial-report-${from}-to-${to}.pdf`,
      });
    } else if (tab === "staff") {
      downloadReportPdf({
        clinicName: data.clinicName,
        title: "Doctor & Staff Activity Report",
        periodLabel: `${from} to ${to}`,
        summaryRows: [["Total Practicing Dentists", String(data.staff.length)]],
        tableHead: ["Dentist", "Appointments", "Completed", "Visits Finalized", "Billed", "Collected"],
        tableRows: data.staff.map((s) => [
          s.fullName,
          s.totalAppointments,
          s.completedAppointments,
          s.visitsFinalized,
          fmtEtb(s.billedEtb),
          fmtEtb(s.collectedEtb),
        ]),
        filename: `fenan-staff-report-${from}-to-${to}.pdf`,
      });
    } else {
      downloadReportPdf({
        clinicName: data.clinicName,
        title: `Clinic ${tab.toUpperCase()} Report`,
        periodLabel: `${from} to ${to}`,
        summaryRows: [
          ["Appointments Total", String(data.appointments.total)],
          ["Completion Rate", `${data.appointments.completionRatePct}%`],
          ["Registered Patients", String(data.patients.totalRegistered)],
          ["Lab Cases in Period", String(data.laboratory.totalCases)],
        ],
        tableHead: ["Top Procedures", "Count", "Estimated Value"],
        tableRows: data.treatments.topProcedures.map((t) => [
          t.procedure,
          t.count,
          fmtEtb(t.revenueEtb),
        ]),
        filename: `fenan-${tab}-report-${from}-to-${to}.pdf`,
      });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reporting & Analytics Center"
        subtitle="Role-authorized clinical, operational, laboratory, and ETB financial reports with Excel & PDF export."
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
            <Button variant="secondary" onClick={handleExportPdf} disabled={!data}>
              <FileText className="h-3.5 w-3.5" /> Export PDF
            </Button>
            <a
              href={`/api/app/reports/export?format=xlsx&from=${from}&to=${to}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B63CE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094FA6] transition-colors shadow-sm"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel (.xlsx)
            </a>
            <a
              href={`/api/app/reports/export?format=csv&from=${from}&to=${to}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0A2540] hover:border-[#0B63CE]"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </a>
          </>
        }
      />

      {/* Date Range & Dentist Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-4 text-xs">
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">From Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">To Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">Filter by Dentist</label>
          <select
            value={dentistId}
            onChange={(e) => setDentistId(e.target.value)}
            className={inputClass}
          >
            <option value="">All Dentists</option>
            {data?.dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const now = new Date();
              setFrom(`${now.getFullYear()}-01-01`);
              setTo(now.toISOString().slice(0, 10));
            }}
          >
            Year to Date
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const now = new Date();
              setFrom(now.toISOString().slice(0, 10));
              setTo(now.toISOString().slice(0, 10));
            }}
          >
            Today
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "financial", label: "Financial", icon: Wallet },
          { key: "patients", label: "Patients", icon: Users },
          { key: "appointments", label: "Appointments", icon: Calendar },
          { key: "treatments", label: "Treatments", icon: BarChart3 },
          { key: "staff", label: "Doctors & Staff", icon: Stethoscope },
          { key: "laboratory", label: "Laboratory", icon: FlaskConical },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                tab === t.key
                  ? "bg-[#0B63CE] text-white"
                  : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading || !data ? (
        <p className="py-12 text-center text-xs text-[#475569]">Computing analytics from database...</p>
      ) : (
        <>
          {/* 1. FINANCIAL */}
          {tab === "financial" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Invoiced (Billed)</p>
                  <p className="mt-1 text-lg font-bold text-[#0A2540]">
                    {fmtEtb(data.financial.totalInvoicedEtb)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Net Cash Collected</p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">
                    {fmtEtb(data.financial.netCollectedEtb)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Outstanding Receivables</p>
                  <p className="mt-1 text-lg font-bold text-amber-700">
                    {fmtEtb(data.financial.totalOutstandingEtb)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Approved Expenses</p>
                  <p className="mt-1 text-lg font-bold text-[#D9232E]">
                    {fmtEtb(data.financial.totalApprovedExpensesEtb)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#0A2540] bg-[#0A2540] p-4 text-white">
                  <p className="text-xs text-blue-200">Collected − Expenses</p>
                  <p className="mt-1 text-lg font-bold">
                    {fmtEtb(data.financial.netCashOperatingBalanceEtb)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <BarList
                  title="Revenue Collected by Payment Method"
                  items={data.financial.paymentMethodBreakdown.map((m) => ({
                    label: m.label.replace(/_/g, " "),
                    value: m.amountEtb,
                  }))}
                  valueFormatter={fmtEtb}
                />
                <BarList
                  title="Billed Revenue by Service"
                  items={data.financial.revenueByService
                    .slice(0, 8)
                    .map((s) => ({ label: s.label, value: s.amountEtb }))}
                  valueFormatter={fmtEtb}
                />
                <BarList
                  title="Billed Revenue by Dentist"
                  items={data.financial.revenueByDentist.map((d) => ({
                    label: d.label,
                    value: d.amountEtb,
                  }))}
                  valueFormatter={fmtEtb}
                />
                <BarList
                  title="Approved Expenses by Category"
                  items={data.financial.expensesByCategory.map((e) => ({
                    label: e.label,
                    value: e.amountEtb,
                  }))}
                  valueFormatter={fmtEtb}
                />
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-[#0A2540]">
                  Outstanding Invoices ({data.financial.outstandingInvoices.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-[#F7F9FC] text-[#475569]">
                      <tr>
                        <th className="px-3 py-2">Invoice #</th>
                        <th className="px-3 py-2">Patient</th>
                        <th className="px-3 py-2">Total</th>
                        <th className="px-3 py-2">Paid</th>
                        <th className="px-3 py-2">Balance Due</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {data.financial.outstandingInvoices.map((inv) => (
                        <tr key={inv.invoiceNumber}>
                          <td className="px-3 py-2 font-mono font-bold text-[#0B63CE]">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-3 py-2">
                            {inv.patientCode} — {inv.patientName}
                          </td>
                          <td className="px-3 py-2 font-mono">{fmtEtb(inv.totalEtb)}</td>
                          <td className="px-3 py-2 font-mono">{fmtEtb(inv.paidEtb)}</td>
                          <td className="px-3 py-2 font-mono font-bold text-[#D9232E]">
                            {fmtEtb(inv.balanceEtb)}
                          </td>
                          <td className="px-3 py-2">
                            <Badge tone="amber">{inv.status}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. PATIENTS */}
          {tab === "patients" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Total Registered</p>
                  <p className="mt-1 text-2xl font-bold text-[#0A2540]">
                    {data.patients.totalRegistered}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">New in Period</p>
                  <p className="mt-1 text-2xl font-bold text-[#0B63CE]">
                    {data.patients.newInPeriod}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Returning in Period</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {data.patients.returningInPeriod}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Inactive (180+ days)</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {data.patients.inactiveOver180Days}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <BarList
                  title="Patients by Gender"
                  items={data.patients.byGender.map((g) => ({ label: g.label, value: g.count }))}
                  valueFormatter={(v) => `${v} patients`}
                />
                <BarList
                  title="Patients by Age Group"
                  items={data.patients.byAgeGroup.map((a) => ({ label: a.label, value: a.count }))}
                  valueFormatter={(v) => `${v} patients`}
                />
                <BarList
                  title="Monthly Registration Trend"
                  items={data.patients.registrationTrend.map((r) => ({
                    label: r.month,
                    value: r.count,
                  }))}
                  valueFormatter={(v) => `${v} new`}
                />
              </div>
            </div>
          )}

          {/* 3. APPOINTMENTS */}
          {tab === "appointments" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Total in Period</p>
                  <p className="mt-1 text-2xl font-bold text-[#0A2540]">
                    {data.appointments.total}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Completed</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {data.appointments.completed}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Cancelled</p>
                  <p className="mt-1 text-2xl font-bold text-[#D9232E]">
                    {data.appointments.cancelled}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Missed (No Show)</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {data.appointments.noShow}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Completion Rate</p>
                  <p className="mt-1 text-2xl font-bold text-[#0B63CE]">
                    {data.appointments.completionRatePct}%
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <BarList
                  title="Appointments by Status"
                  items={data.appointments.byStatus.map((s) => ({
                    label: s.label.replace(/_/g, " "),
                    value: s.count,
                  }))}
                  valueFormatter={(v) => String(v)}
                />
                <BarList
                  title="Appointments by Dentist"
                  items={data.appointments.byDentist.map((d) => ({
                    label: d.label,
                    value: d.count,
                  }))}
                  valueFormatter={(v) => String(v)}
                />
                <BarList
                  title="Appointments by Service"
                  items={data.appointments.byService.map((s) => ({
                    label: s.label,
                    value: s.count,
                  }))}
                  valueFormatter={(v) => String(v)}
                />
              </div>
            </div>
          )}

          {/* 4. TREATMENTS */}
          {tab === "treatments" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Treatment Plans Created</p>
                  <p className="mt-1 text-2xl font-bold text-[#0A2540]">
                    {data.treatments.totalPlans}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Pending Approval</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {data.treatments.pendingPlans}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Completed Plans</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {data.treatments.completedPlans}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <BarList
                  title="Most Frequent Dental Procedures"
                  items={data.treatments.topProcedures.map((p) => ({
                    label: p.procedure,
                    value: p.count,
                  }))}
                  valueFormatter={(v) => `${v} cases`}
                />
                <BarList
                  title="Treatment Plans by Status"
                  items={data.treatments.plansByStatus.map((s) => ({
                    label: s.label.replace(/_/g, " "),
                    value: s.count,
                  }))}
                  valueFormatter={(v) => String(v)}
                />
              </div>
            </div>
          )}

          {/* 5. DOCTORS & STAFF */}
          {tab === "staff" && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden text-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Dentist / Clinician</th>
                      <th className="px-4 py-3 font-semibold">Appointments</th>
                      <th className="px-4 py-3 font-semibold">Completed</th>
                      <th className="px-4 py-3 font-semibold">Finalized Visits</th>
                      <th className="px-4 py-3 font-semibold">Plans Created</th>
                      <th className="px-4 py-3 font-semibold">Attributed Billed</th>
                      <th className="px-4 py-3 font-semibold">Attributed Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {data.staff.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0A2540]">{s.fullName}</p>
                          <p className="text-[11px] text-[#475569]">{s.specialty || "—"}</p>
                        </td>
                        <td className="px-4 py-3 font-mono">{s.totalAppointments}</td>
                        <td className="px-4 py-3 font-mono">{s.completedAppointments}</td>
                        <td className="px-4 py-3 font-mono">{s.visitsFinalized}</td>
                        <td className="px-4 py-3 font-mono">{s.treatmentPlansCreated}</td>
                        <td className="px-4 py-3 font-mono font-semibold">{fmtEtb(s.billedEtb)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                          {fmtEtb(s.collectedEtb)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. LABORATORY */}
          {tab === "laboratory" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Total Lab Cases</p>
                  <p className="mt-1 text-2xl font-bold text-[#0A2540]">
                    {data.laboratory.totalCases}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Pending / In Lab</p>
                  <p className="mt-1 text-2xl font-bold text-[#0B63CE]">
                    {data.laboratory.pendingCases}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Delayed Cases</p>
                  <p className="mt-1 text-2xl font-bold text-[#D9232E]">
                    {data.laboratory.delayedCases}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Avg Turnaround</p>
                  <p className="mt-1 text-2xl font-bold text-[#0A2540]">
                    {data.laboratory.avgTurnaroundDays} days
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                  <p className="text-xs text-[#475569]">Outstanding Lab Cost</p>
                  <p className="mt-1 text-lg font-bold text-amber-700">
                    {fmtEtb(data.laboratory.outstandingCostEtb)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <BarList
                  title="Cases by Type"
                  items={data.laboratory.byType.map((t) => ({
                    label: t.label.replace(/_/g, " "),
                    value: t.count,
                  }))}
                  valueFormatter={(v) => `${v} cases`}
                />
                <BarList
                  title="Costs by Partner Laboratory"
                  items={data.laboratory.byLaboratory.map((l) => ({
                    label: `${l.label} (${l.count} cases)`,
                    value: l.costEtb,
                  }))}
                  valueFormatter={fmtEtb}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
