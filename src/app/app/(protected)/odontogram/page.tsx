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
        <h1 className="font-serif text-3xl font-semibold text-[#123524]">
          Interactive Dental Chart (Odontogram)
        </h1>
        <p className="text-xs text-[#55615B]">
          Select a patient to open their FDI two-digit permanent/primary odontogram and periodontal chart.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {patients.map((p) => (
          <Link
            key={p.id}
            href={`/app/patients/${p.id}`}
            className="flex items-center justify-between rounded-2xl border border-[#E2E6E4] bg-white p-5 transition-colors hover:border-[#123524]"
          >
            <div>
              <p className="font-mono text-xs font-semibold text-[#B88E3D]">{p.patientCode}</p>
              <p className="mt-1 font-serif text-lg font-semibold text-[#123524]">{p.fullName}</p>
              <p className="text-xs text-[#55615B]">{p.phone}</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-[#123524]">
              <Activity className="h-4 w-4 text-[#B88E3D]" />
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

