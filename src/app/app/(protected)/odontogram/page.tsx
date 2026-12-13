import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Activity, ArrowRight } from "lucide-react";

export default async function OdontogramLauncherPage() {
  await connection();
  try {
    await requirePermission("clinical:view");
  } catch {
    redirect("/app");
  }
  const patients = await prisma.patient.findMany({
    orderBy: { fullName: "asc" },
    select: { id: true, patientCode: true, fullName: true, phone: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2540]">
          Interactive Dental Chart (Odontogram)
        </h1>
        <p className="mt-1 text-xs text-[#475569]">
          Select a patient to open their FDI two-digit permanent/primary odontogram and periodontal chart.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {patients.map((p) => (
          <Link
            key={p.id}
            href={`/app/patients/${p.id}`}
            className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#0B63CE] hover:shadow-sm"
          >
            <div>
              <p className="font-mono text-xs font-bold text-[#0B63CE]">{p.patientCode}</p>
              <p className="mt-1 text-base font-bold text-[#0A2540]">{p.fullName}</p>
              <p className="text-xs text-[#475569]">{p.phone}</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-[#0B63CE]">
              <Activity className="h-4 w-4" />
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
