import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requirePermission("reports:view");
    const invoices = await prisma.invoice.findMany({
      include: { patient: { select: { patientCode: true, fullName: true } } },
      orderBy: { issuedAt: "desc" },
    });

    const header = "InvoiceNumber,PatientCode,PatientName,SubtotalETB,DiscountETB,TotalETB,PaidETB,BalanceETB,Status,IssuedAt";
    const rows = invoices.map((inv) => {
      const safeName = `"${inv.patient.fullName.replace(/"/g, '""')}"`;
      return [
        inv.invoiceNumber,
        inv.patient.patientCode,
        safeName,
        inv.subtotalEtb,
        inv.discountEtb,
        inv.totalEtb,
        inv.paidEtb,
        inv.balanceEtb,
        inv.status,
        inv.issuedAt.toISOString(),
      ].join(",");
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "REPORT_EXPORT_CSV",
      entityType: "Invoice",
      details: { rowCount: invoices.length },
    });

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="fenan-invoices-report.csv"',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}

