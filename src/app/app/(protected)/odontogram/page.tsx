import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { OdontogramPatientSearch } from "@/components/app/OdontogramPatientSearch";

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
        <p className="mt-1 text-sm text-[#475569]">
          Search and select a patient to open their FDI two-digit permanent/primary odontogram and periodontal chart.
        </p>
      </div>

      <OdontogramPatientSearch patients={patients} />
    </div>
  );
}
