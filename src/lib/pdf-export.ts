import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadInvoicePdf(params: {
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  invoiceNumber: string;
  status: string;
  issuedAt: string;
  patientName: string;
  patientCode: string;
  patientPhone?: string;
  dentistName?: string | null;
  items: { description: string; toothRef?: string | null; quantity: number; unitPrice: number; lineTotal: number }[];
  subtotalEtb: number;
  discountEtb: number;
  taxEtb: number;
  totalEtb: number;
  paidEtb: number;
  balanceEtb: number;
  footerText?: string | null;
}) {
  const doc = new jsPDF();
  const fmt = (n: number) => `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(params.clinicName || "Fenan Dental Clinic", 14, 15);
  doc.setFontSize(9);
  doc.text(params.clinicAddress || "Goro Adebabay, Addis Ababa, Ethiopia", 14, 22);
  doc.text(`Tel: ${params.clinicPhone || "+251 912 819 999"}`, 14, 28);

  doc.setFontSize(14);
  doc.text("INVOICE", 196, 15, { align: "right" });
  doc.setFontSize(10);
  doc.text(params.invoiceNumber, 196, 22, { align: "right" });
  doc.text(`Status: ${params.status}`, 196, 28, { align: "right" });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(`Patient: ${params.patientName} (${params.patientCode})`, 14, 45);
  if (params.patientPhone) doc.text(`Phone: ${params.patientPhone}`, 14, 51);
  doc.text(`Issued: ${new Date(params.issuedAt).toLocaleDateString()}`, 196, 45, { align: "right" });
  if (params.dentistName) {
    doc.text(`Clinician: ${params.dentistName}`, 196, 51, { align: "right" });
  }

  autoTable(doc, {
    startY: 58,
    head: [["Description", "Tooth", "Qty", "Unit Price", "Line Total"]],
    body: params.items.map((it) => [
      it.description,
      it.toothRef || "—",
      String(it.quantity),
      fmt(it.unitPrice),
      fmt(it.lineTotal),
    ]),
    headStyles: { fillColor: [11, 99, 206] },
    styles: { fontSize: 9 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 110;
  let y = finalY + 10;
  const line = (label: string, val: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.text(label, 130, y);
    doc.text(val, 196, y, { align: "right" });
    y += 6;
  };
  line("Subtotal:", fmt(params.subtotalEtb));
  if (params.discountEtb > 0) line("Discount:", `- ${fmt(params.discountEtb)}`);
  if (params.taxEtb > 0) line("Tax:", fmt(params.taxEtb));
  line("Total:", fmt(params.totalEtb), true);
  line("Amount Paid:", fmt(params.paidEtb));
  line("Balance Due:", fmt(params.balanceEtb), true);

  if (params.footerText) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(params.footerText, 105, 282, { align: "center" });
  }

  doc.save(`${params.invoiceNumber}.pdf`);
}

export function downloadReportPdf(params: {
  clinicName: string;
  title: string;
  periodLabel: string;
  summaryRows: [string, string][];
  tableHead: string[];
  tableRows: (string | number)[][];
  filename: string;
}) {
  const doc = new jsPDF();
  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(params.clinicName, 14, 13);
  doc.setFontSize(10);
  doc.text(params.title, 14, 21);
  doc.text(params.periodLabel, 196, 21, { align: "right" });

  doc.setTextColor(15, 23, 42);
  autoTable(doc, {
    startY: 36,
    head: [["Metric", "Value"]],
    body: params.summaryRows,
    headStyles: { fillColor: [10, 37, 64] },
    styles: { fontSize: 9 },
  });

  const nextY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 85;
  if (params.tableRows.length > 0) {
    autoTable(doc, {
      startY: nextY + 8,
      head: [params.tableHead],
      body: params.tableRows,
      headStyles: { fillColor: [11, 99, 206] },
      styles: { fontSize: 8 },
    });
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated ${new Date().toLocaleString()}`, 14, 287);
  doc.save(params.filename);
}

