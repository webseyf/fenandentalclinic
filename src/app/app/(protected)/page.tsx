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
  FlaskConical,
  MessageSquareHeart,
} from "lucide-react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEtb, getSessionUser } from "@/lib/auth";
import { ZERO_ETB } from "@/lib/decimal";

export default async function AppDashboardPage() {
  await connection();
  const user = await getSessionUser();
  if (!user) {
    redirect("/app/login");
  }

  const perms = user.permissions;
  const canAppointments = perms.includes("appointments:view");
  const canPatients = perms.includes("patients:view");
  const canBilling = perms.includes("billing:view");
  const canInventory = perms.includes("inventory:view");
  const canLab = perms.includes("lab:manage");
  const canFeedback = perms.includes("feedback:manage");
  const canAudit = perms.includes("audit:view");

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  const todayStr = new Date().toISOString().slice(0, 10);

  const [
    todayAppointments,
    pendingWebRequests,
    totalPatients,
    invoices,
    todayPayments,
    inventoryItems,
    delayedLabCount,
    newFeedbackCount,
    recentAudit,
  ] = await Promise.all([
    canAppointments
      ? prisma.appointment.findMany({
          where: {
            scheduledStart: { gte: startOfDay, lte: endOfDay },
            ...(user.role === "DENTIST" ? { dentistId: user.id } : {}),
          },
          include: { patient: true, dentist: true, chair: true },
          orderBy: { scheduledStart: "asc" },
        })
      : [],
    canAppointments
      ? prisma.appointment.findMany({
          where: { status: "PENDING_REQUEST" },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : [],
    canPatients ? prisma.patient.count() : 0,
    canBilling
      ? prisma.invoice.findMany({
          where: { status: { in: ["UNPAID", "PARTIAL"] } },
          select: { balanceEtb: true },
        })
      : [],
    canBilling
      ? prisma.payment.findMany({
          where: { paidAt: { gte: startOfDay, lte: endOfDay } },
          select: { amountEtb: true, isRefund: true, isReversal: true },
        })
      : [],
    canInventory
      ? prisma.inventoryItem.findMany({
          select: { quantityOnHand: true, reorderLevel: true },
        })
      : [],
    canLab
      ? prisma.labCase.count({
          where: {
            expectedDelivery: { lt: todayStr },
            status: {
              notIn: [
                "RECEIVED_BY_CLINIC",
                "READY_FOR_FITTING",
                "FITTED_COMPLETED",
                "CANCELLED",
              ],
            },
          },
        })
      : 0,
    canFeedback ? prisma.patientFeedback.count({ where: { status: "NEW" } }) : 0,
    canAudit
      ? prisma.auditEvent.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          include: { actor: { select: { fullName: true } } },
        })
      : [],
  ]);

  const checkedIn = todayAppointments.filter((a) => a.status === "CHECKED_IN").length;
  const waiting = todayAppointments.filter(
    (a) => a.status === "CHECKED_IN" || a.status === "WAITLIST"
  ).length;
  const completed = todayAppointments.filter((a) => a.status === "COMPLETED").length;
  const outstandingBalance = invoices.reduce((sum, inv) => sum.plus(inv.balanceEtb), ZERO_ETB);
  const todayCollections = todayPayments.reduce(
    (sum, p) => (p.isRefund || p.isReversal ? sum.minus(p.amountEtb) : sum.plus(p.amountEtb)),
    ZERO_ETB
  );
  const lowStockCount = inventoryItems.filter(
    (i) => i.quantityOnHand <= i.reorderLevel
  ).length;

  const kpis = [
    canAppointments && {
      label: "Today's Appointments",
      value: String(todayAppointments.length),
      sub: `${checkedIn} checked in · ${completed} completed`,
      icon: Calendar,
      href: "/app/appointments",
    },
    canAppointments && {
      label: "Waiting Queue",
      value: String(waiting),
      sub: `${pendingWebRequests.length} pending web requests`,
      icon: Clock,
      href: perms.includes("reception:manage") ? "/app/reception" : "/app/appointments",
    },
    canPatients && {
      label: "Registered Patients",
      value: String(totalPatients),
      sub: "Active patient registry",
      icon: Users,
      href: "/app/patients",
    },
    canBilling && {
      label: "Today's Net Collections",
      value: formatEtb(todayCollections),
      sub: `Outstanding: ${formatEtb(outstandingBalance)}`,
      icon: Wallet,
      href: "/app/billing",
    },
  ].filter(Boolean) as {
    label: string;
    value: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
    href: string;
  }[];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2540]">
            Clinic Operations Overview
          </h1>
          <p className="mt-1 text-xs text-[#475569]">
            Welcome back, {user.fullName} · Fenan Dental Clinic, Goro Adebabay
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {perms.includes("reception:manage") && (
            <Link
              href="/app/reception"
              className="rounded-xl bg-[#0B63CE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#094FA6] transition-colors shadow-sm"
            >
              Open Reception Desk
            </Link>
          )}
          {perms.includes("patients:write") && (
            <Link
              href="/app/patients"
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0A2540] hover:border-[#0B63CE] hover:text-[#0B63CE] transition-colors"
            >
              Register Patient
            </Link>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      {kpis.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.label}
                href={kpi.href}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#0B63CE] hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#475569]">{kpi.label}</span>
                  <Icon className="h-4 w-4 text-[#0B63CE]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#0A2540]">{kpi.value}</p>
                <p className="mt-1 text-xs text-[#475569]">{kpi.sub}</p>
              </Link>
            );
          })}
        </div>
      )}

      {/* Alerts Bar */}
      {(pendingWebRequests.length > 0 ||
        lowStockCount > 0 ||
        delayedLabCount > 0 ||
        newFeedbackCount > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {pendingWebRequests.length > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-blue-200 bg-[#EAF2FD] p-4 text-xs">
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 text-[#0B63CE]" />
                <span className="text-[#0A2540]">
                  <strong>{pendingWebRequests.length}</strong> online appointment request(s) awaiting confirmation.
                </span>
              </div>
              <Link href="/app/reception" className="font-semibold text-[#0B63CE] hover:underline">
                Review
              </Link>
            </div>
          )}
          {lowStockCount > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                <span className="text-amber-950">
                  <strong>{lowStockCount}</strong> inventory item(s) at or below reorder level.
                </span>
              </div>
              <Link href="/app/inventory" className="font-semibold text-amber-900 hover:underline">
                Inspect Stock
              </Link>
            </div>
          )}
          {delayedLabCount > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-xs">
              <div className="flex items-center gap-3">
                <FlaskConical className="h-4 w-4 text-[#D9232E]" />
                <span className="text-red-900">
                  <strong>{delayedLabCount}</strong> laboratory case(s) past expected delivery date.
                </span>
              </div>
              <Link href="/app/laboratory" className="font-semibold text-[#D9232E] hover:underline">
                View Cases
              </Link>
            </div>
          )}
          {newFeedbackCount > 0 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs">
              <div className="flex items-center gap-3">
                <MessageSquareHeart className="h-4 w-4 text-[#0B63CE]" />
                <span className="text-[#0A2540]">
                  <strong>{newFeedbackCount}</strong> new patient feedback submission(s) to review.
                </span>
              </div>
              <Link href="/app/feedback" className="font-semibold text-[#0B63CE] hover:underline">
                Open Feedback
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {canAppointments && (
          <div
            className={`${
              canAudit ? "lg:col-span-7" : "lg:col-span-12"
            } rounded-2xl border border-[#E2E8F0] bg-white p-5`}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-base font-bold text-[#0A2540]">
                Today&apos;s Appointments
              </h2>
              <Link
                href="/app/appointments"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B63CE] hover:underline"
              >
                Full Calendar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {todayAppointments.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#475569]">
                No appointments scheduled for today yet.
              </p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {todayAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#0A2540]">
                        {appt.patient?.fullName || appt.guestName || "Walk-In"}
                      </p>
                      <p className="text-[#475569]">
                        {appt.serviceName} · {appt.dentist?.fullName || "Unassigned"} ·{" "}
                        {appt.chair?.name || "No chair"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium text-[#0A2540]">
                        {new Date(appt.scheduledStart).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <span className="inline-block mt-0.5 rounded-full bg-[#EAF2FD] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B63CE]">
                        {appt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {canAudit && (
          <div
            className={`${
              canAppointments ? "lg:col-span-5" : "lg:col-span-12"
            } rounded-2xl border border-[#E2E8F0] bg-white p-5`}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-base font-bold text-[#0A2540]">
                Recent Activity & Audit Log
              </h2>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-3 space-y-3">
              {recentAudit.map((ev) => (
                <div key={ev.id} className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0A2540]">{ev.action}</p>
                    <p className="text-[11px] text-[#475569]">
                      {ev.actor?.fullName || ev.actorRole} · {ev.entityType}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#475569]">
                    {new Date(ev.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
