import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";
import { toEtbNumber } from "@/lib/decimal";

export async function GET(req: Request) {
  try {
    const user = await requirePermission("reports:view");
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") || "csv";
    const fromStr = searchParams.get("from") || "2000-01-01";
    const toStr = searchParams.get("to") || new Date().toISOString().slice(0, 10);

    const rangeStart = new Date(`${fromStr}T00:00:00.000`);
    const rangeEnd = new Date(`${toStr}T23:59:59.999`);

    const [invoices, payments, expenses, appointments, labCases, clinic] = await Promise.all([
      prisma.invoice.findMany({
        where: { issuedAt: { gte: rangeStart, lte: rangeEnd } },
        include: {
          patient: { select: { patientCode: true, fullName: true } },
          dentist: { select: { fullName: true } },
        },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.payment.findMany({
        where: { paidAt: { gte: rangeStart, lte: rangeEnd } },
        include: {
          invoice: {
            select: {
              invoiceNumber: true,
              patient: { select: { patientCode: true, fullName: true } },
            },
          },
          receivedBy: { select: { fullName: true } },
        },
        orderBy: { paidAt: "desc" },
      }),
      prisma.expense.findMany({
        where: { expenseDate: { gte: rangeStart, lte: rangeEnd } },
        include: { category: { select: { name: true } }, recordedBy: { select: { fullName: true } } },
        orderBy: { expenseDate: "desc" },
      }),
      prisma.appointment.findMany({
        where: { scheduledStart: { gte: rangeStart, lte: rangeEnd } },
        include: {
          patient: { select: { patientCode: true, fullName: true } },
          dentist: { select: { fullName: true } },
        },
        orderBy: { scheduledStart: "desc" },
      }),
      prisma.labCase.findMany({
        where: { createdAt: { gte: rangeStart, lte: rangeEnd } },
        include: {
          patient: { select: { patientCode: true, fullName: true } },
          dentist: { select: { fullName: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.clinicSetting.findUnique({ where: { id: "default" } }),
    ]);

    if (format === "xlsx") {
      if (!user.permissions.includes("reports:export")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const wb = new ExcelJS.Workbook();
      wb.creator = clinic?.clinicName || "Fenan Dental Clinic";
      wb.created = new Date();

      const styleHeader = (ws: ExcelJS.Worksheet) => {
        const hdr = ws.getRow(1);
        hdr.font = { bold: true, color: { argb: "FFFFFFFF" } };
        hdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A2540" } };
      };

      // Sheet 1: Invoices
      const wsInv = wb.addWorksheet("Invoices");
      wsInv.columns = [
        { header: "Invoice #", key: "invoiceNumber", width: 18 },
        { header: "Patient Code", key: "patientCode", width: 14 },
        { header: "Patient Name", key: "patientName", width: 28 },
        { header: "Dentist", key: "dentist", width: 22 },
        { header: "Subtotal (ETB)", key: "subtotal", width: 15 },
        { header: "Discount (ETB)", key: "discount", width: 15 },
        { header: "Tax (ETB)", key: "tax", width: 13 },
        { header: "Total (ETB)", key: "total", width: 15 },
        { header: "Paid (ETB)", key: "paid", width: 15 },
        { header: "Balance (ETB)", key: "balance", width: 15 },
        { header: "Status", key: "status", width: 12 },
        { header: "Issued Date", key: "issuedAt", width: 14 },
      ];
      styleHeader(wsInv);
      for (const inv of invoices) {
        wsInv.addRow({
          invoiceNumber: inv.invoiceNumber,
          patientCode: inv.patient.patientCode,
          patientName: inv.patient.fullName,
          dentist: inv.dentist?.fullName || "Unassigned",
          subtotal: toEtbNumber(inv.subtotalEtb),
          discount: toEtbNumber(inv.discountEtb),
          tax: toEtbNumber(inv.taxEtb),
          total: toEtbNumber(inv.totalEtb),
          paid: toEtbNumber(inv.paidEtb),
          balance: toEtbNumber(inv.balanceEtb),
          status: inv.status,
          issuedAt: inv.issuedAt.toISOString().slice(0, 10),
        });
      }

      // Sheet 2: Payments
      const wsPay = wb.addWorksheet("Payments");
      wsPay.columns = [
        { header: "Receipt #", key: "receipt", width: 18 },
        { header: "Invoice #", key: "invoice", width: 18 },
        { header: "Patient", key: "patient", width: 28 },
        { header: "Method", key: "method", width: 16 },
        { header: "Type", key: "type", width: 12 },
        { header: "Amount (ETB)", key: "amount", width: 15 },
        { header: "Reference", key: "ref", width: 20 },
        { header: "Received By", key: "staff", width: 22 },
        { header: "Date", key: "paidAt", width: 18 },
      ];
      styleHeader(wsPay);
      for (const p of payments) {
        wsPay.addRow({
          receipt: p.receiptNumber,
          invoice: p.invoice.invoiceNumber,
          patient: `${p.invoice.patient.patientCode} ${p.invoice.patient.fullName}`,
          method: p.method,
          type: p.isReversal ? "Reversal" : p.isRefund ? "Refund" : "Payment",
          amount: toEtbNumber(p.amountEtb),
          ref: p.referenceNumber || "",
          staff: p.receivedBy.fullName,
          paidAt: p.paidAt.toISOString().slice(0, 16).replace("T", " "),
        });
      }

      // Sheet 3: Expenses
      const wsExp = wb.addWorksheet("Expenses");
      wsExp.columns = [
        { header: "Expense #", key: "num", width: 18 },
        { header: "Category", key: "cat", width: 24 },
        { header: "Description", key: "desc", width: 32 },
        { header: "Supplier/Recipient", key: "sup", width: 24 },
        { header: "Method", key: "method", width: 14 },
        { header: "Amount (ETB)", key: "amt", width: 15 },
        { header: "Status", key: "status", width: 12 },
        { header: "Date", key: "date", width: 14 },
      ];
      styleHeader(wsExp);
      for (const e of expenses) {
        wsExp.addRow({
          num: e.expenseNumber,
          cat: e.category.name,
          desc: e.description,
          sup: e.supplierOrRecipient || "",
          method: e.method,
          amt: toEtbNumber(e.amountEtb),
          status: e.status,
          date: e.expenseDate.toISOString().slice(0, 10),
        });
      }

      // Sheet 4: Appointments
      const wsAppt = wb.addWorksheet("Appointments");
      wsAppt.columns = [
        { header: "Date/Time", key: "start", width: 20 },
        { header: "Patient", key: "patient", width: 26 },
        { header: "Service", key: "service", width: 26 },
        { header: "Dentist", key: "dentist", width: 22 },
        { header: "Status", key: "status", width: 16 },
        { header: "Source", key: "source", width: 14 },
      ];
      styleHeader(wsAppt);
      for (const a of appointments) {
        wsAppt.addRow({
          start: a.scheduledStart.toISOString().slice(0, 16).replace("T", " "),
          patient: a.patient?.fullName || a.guestName || "Walk-In",
          service: a.serviceName,
          dentist: a.dentist?.fullName || "Unassigned",
          status: a.status,
          source: a.source,
        });
      }

      // Sheet 5: Lab Cases
      const wsLab = wb.addWorksheet("Laboratory Cases");
      wsLab.columns = [
        { header: "Case #", key: "caseNumber", width: 16 },
        { header: "Patient", key: "patient", width: 26 },
        { header: "Dentist", key: "dentist", width: 22 },
        { header: "Laboratory", key: "lab", width: 24 },
        { header: "Type", key: "type", width: 18 },
        { header: "Procedure", key: "proc", width: 28 },
        { header: "Status", key: "status", width: 20 },
        { header: "Actual Cost (ETB)", key: "cost", width: 16 },
        { header: "Paid (ETB)", key: "paid", width: 14 },
      ];
      styleHeader(wsLab);
      for (const lc of labCases) {
        wsLab.addRow({
          caseNumber: lc.caseNumber,
          patient: `${lc.patient.patientCode} ${lc.patient.fullName}`,
          dentist: lc.dentist.fullName,
          lab: lc.laboratoryName,
          type: lc.caseType,
          proc: lc.procedure,
          status: lc.status,
          cost: toEtbNumber(lc.actualCostEtb),
          paid: toEtbNumber(lc.paidEtb),
        });
      }

      const buf = await wb.xlsx.writeBuffer();
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "REPORT_EXPORT_XLSX",
        entityType: "Report",
        ipAddress: getClientIp(req),
        details: { fromStr, toStr, invoiceCount: invoices.length },
      });

      return new NextResponse(Buffer.from(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="fenan-clinic-report-${fromStr}-to-${toStr}.xlsx"`,
        },
      });
    }

    // Default CSV fallback
    const header =
      "InvoiceNumber,PatientCode,PatientName,SubtotalETB,DiscountETB,TaxETB,TotalETB,PaidETB,BalanceETB,Status,IssuedAt";
    const rows = invoices.map((inv) => {
      const safeName = `"${inv.patient.fullName.replace(/"/g, '""')}"`;
      return [
        inv.invoiceNumber,
        inv.patient.patientCode,
        safeName,
        inv.subtotalEtb.toFixed(2),
        inv.discountEtb.toFixed(2),
        inv.taxEtb.toFixed(2),
        inv.totalEtb.toFixed(2),
        inv.paidEtb.toFixed(2),
        inv.balanceEtb.toFixed(2),
        inv.status,
        inv.issuedAt.toISOString(),
      ].join(",");
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "REPORT_EXPORT_CSV",
      entityType: "Invoice",
      ipAddress: getClientIp(req),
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
    console.error("Export error:", err);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
