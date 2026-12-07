import Link from "next/link";
import {
  Calendar,
  Users,
  Clock,
  CheckCircle2,
  Wallet,
  AlertTriangle,
  ArrowRight,
  Bell,
} from "lucide-react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatEtb } from "@/lib/auth";

export default async function AppDashboardPage() {
  await connection();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const [
    todayAppointments,
    pendingWebRequests,
    totalPatients,
    invoices,
    todayPayments,
    lowStockCount,
    recentAudit,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { scheduledStart: { gte: startOfDay, lte: endOfDay } },
      include: { patient: true, dentist: true, chair: true },
      orderBy: { scheduledStart: "asc" },
    }),
    prisma.appointment.findMany({
      where: { status: "PENDING_REQUEST" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.patient.count(),
    prisma.invoice.findMany({
      where: { status: { in: ["UNPAID", "PARTIAL"] } },
      select: { balanceEtb: true },
    }),
    prisma.payment.findMany({
      where: { paidAt: { gte: startOfDay, lte: endOfDay }, isRefund: false },
      select: { amountEtb: true },
    }),
    prisma.inventoryItem.count({
      where: { quantityOnHand: { lte: 5 } },
    }),
    prisma.auditEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { actor: { select: { fullName: true } } },
    }),
  ]);

  const checkedIn = todayAppointments.filter((a) => a.status === "CHECKED_IN").length;
  const waiting = todayAppointments.filter(
    (a) => a.status === "CHECKED_IN" || a.status === "WAITLIST"
  ).length;
  const completed = todayAppointments.filter((a) => a.status === "COMPLETED").length;
  const outstandingBalance = invoices.reduce((sum, inv) => sum + inv.balanceEtb, 0);
  const todayCollections = todayPayments.reduce((sum, p) => sum + p.amountEtb, 0);

  const kpis = [
    {
      label: "Today's Appointments",
      value: String(todayAppointments.length),
      sub: `${checkedIn} checked in · ${completed} completed`,
      icon: Calendar,
      href: "/app/appointments",
    },
    {
      label: "Waiting Queue",
      value: String(waiting),
      sub: `${pendingWebRequests.length} pending web requests`,
      icon: Clock,
      href: "/app/reception",
    },
    {
      label: "Registered Patients",
      value: String(totalPatients),
      sub: "Active patient registry",
      icon: Users,
      href: "/app/patients",
    },
    {
      label: "Today's Collections",
      value: formatEtb(todayCollections),
      sub: `Outstanding: ${formatEtb(outstandingBalance)}`,
      icon: Wallet,
      href: "/app/billing",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123524]">
            Clinic Operations Overview
          </h1>
          <p className="text-xs text-[#55615B]">
            Live operational summary — Fenan Dental Clinic, Goro Adebabay
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/app/reception"
            className="rounded-full bg-[#123524] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#0B2217]"
          >
            Open Reception Desk
          </Link>
          <Link
            href="/app/patients"
            className="rounded-full border border-[#DDD5C7] bg-white px-4 py-2 text-xs font-medium text-[#123524] hover:border-[#123524]"
          >
            Register Patient
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="rounded-2xl border border-[#E2E6E4] bg-white p-5 transition-colors hover:border-[#123524]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#55615B]">{kpi.label}</span>
                <Icon className="h-4 w-4 text-[#B88E3D]" />
              </div>
              <p className="mt-2 font-serif text-2xl font-semibold text-[#123524]">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-[#55615B]">{kpi.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Alerts Bar */}
      {(pendingWebRequests.length > 0 || lowStockCount > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pendingWebRequests.length > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#B88E3D]/40 bg-[#F5ECD8]/60 p-4 text-xs">
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 text-[#B88E3D]" />
                <span>
                  <strong>{pendingWebRequests.length}</strong> online appointment request(s) awaiting
                  reception confirmation.
                </span>
              </div>
              <Link
                href="/app/reception"
                className="font-semibold text-[#123524] underline"
              >
                Review
              </Link>
            </div>
          )}
          {lowStockCount > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                <span>
                  <strong>{lowStockCount}</strong> inventory item(s) at or below reorder threshold.
                </span>
              </div>
              <Link
                href="/app/inventory"
                className="font-semibold text-amber-900 underline"
              >
                Inspect Stock
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's Schedule */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E2E6E4] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#EFE9DD] pb-3">
            <h2 className="font-serif text-xl font-semibold text-[#123524]">
              Today&apos;s Appointments
            </h2>
            <Link
              href="/app/appointments"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#123524] hover:underline"
            >
              Full Calendar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {todayAppointments.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#55615B]">
              No appointments scheduled for today yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F0ECE3]">
              {todayAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex items-center justify-between gap-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#123524]">
                      {appt.patient?.fullName || appt.guestName || "Walk-In"}
                    </p>
                    <p className="text-[#55615B]">
                      {appt.serviceName} · {appt.dentist?.fullName || "Unassigned"} ·{" "}
                      {appt.chair?.name || "No chair"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-medium text-[#123524]">
                      {new Date(appt.scheduledStart).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <span className="inline-block mt-0.5 rounded-full bg-[#EFE9DD] px-2 py-0.5 text-[10px] font-semibold text-[#123524]">
                      {appt.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Audit Trail */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E2E6E4] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#EFE9DD] pb-3">
            <h2 className="font-serif text-xl font-semibold text-[#123524]">
              Recent Activity & Audit Log
            </h2>
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          </div>
          <div className="mt-3 space-y-3">
            {recentAudit.map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-[#1E2421]">{ev.action}</p>
                  <p className="text-[11px] text-[#55615B]">
                    {ev.actor?.fullName || ev.actorRole} · {ev.entityType}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-[#55615B]">
                  {new Date(ev.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

