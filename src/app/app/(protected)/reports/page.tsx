import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEtb, requirePermission } from "@/lib/auth";
import { Download } from "lucide-react";

export default async function ReportsPage() {
  await connection();
  try {
    await requirePermission("reports:view");
  } catch {
    redirect("/app");
  }
  const [invoices, payments, appointments, plans, lowStock] = await Promise.all([
    prisma.invoice.findMany(),
    prisma.payment.findMany({ where: { isRefund: false } }),
    prisma.appointment.findMany(),
    prisma.treatmentPlan.findMany(),
    prisma.inventoryItem.findMany({ where: { quantityOnHand: { lte: 5 } } }),
  ]);

  const totalBilled = invoices.reduce((s, i) => s + i.totalEtb, 0);
  const totalCollected = payments.reduce((s, p) => s + p.amountEtb, 0);
  const totalOutstanding = invoices.reduce((s, i) => s + i.balanceEtb, 0);

  const apptByStatus = appointments.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  const plansByStatus = plans.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-[#0A2540]">
            Operational & Financial Reports
          </h1>
          <p className="text-xs text-[#475569]">
            Real-time clinic analytics computed directly from verified database records (ETB).
          </p>
        </div>
        <a
          href="/api/app/reports/export"
          className="inline-flex items-center gap-2 self-start rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#094FA6]"
        >
          <Download className="h-3.5 w-3.5" />
          Export Invoices CSV
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5">
          <p className="text-xs text-[#55615B]">Total Billed</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[#123524]">
            {formatEtb(totalBilled)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5">
          <p className="text-xs text-[#55615B]">Total Collected</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-emerald-700">
            {formatEtb(totalCollected)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5">
          <p className="text-xs text-[#55615B]">Outstanding Balances</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-amber-700">
            {formatEtb(totalOutstanding)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5 text-xs">
          <h2 className="font-serif text-xl font-semibold text-[#123524]">
            Appointments by Status
          </h2>
          <div className="mt-3 space-y-2">
            {Object.entries(apptByStatus).map(([status, count]) => (
              <div key={status} className="flex justify-between border-b border-[#F0ECE3] py-1.5">
                <span>{status}</span>
                <span className="font-mono font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E6E4] bg-white p-5 text-xs">
          <h2 className="font-serif text-xl font-semibold text-[#123524]">
            Treatment Plan Progress & Low Stock
          </h2>
          <div className="mt-3 space-y-2">
            {Object.entries(plansByStatus).map(([status, count]) => (
              <div key={status} className="flex justify-between border-b border-[#F0ECE3] py-1.5">
                <span>Plan: {status}</span>
                <span className="font-mono font-semibold">{count}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2 text-amber-800 font-semibold">
              <span>Low-Stock Alerts</span>
              <span className="font-mono">{lowStock.length} item(s)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

