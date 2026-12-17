import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const fmtEtb = (n: number) =>
  `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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

  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(params.clinicName || "Fenan Dental Clinic", 14, 15);
  doc.setFontSize(9);
  doc.text(params.clinicAddress || "Goro Adebabay, Addis Ababa, Ethiopia", 14, 22);
  doc.text(`Tel: ${params.clinicPhone || "+251 912 819 999"}`, 14, 28);

  doc.setFontSize(14);
  doc.text("BILLING STATEMENT", 196, 15, { align: "right" });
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
      fmtEtb(it.unitPrice),
      fmtEtb(it.lineTotal),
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
  line("Subtotal:", fmtEtb(params.subtotalEtb));
  if (params.discountEtb > 0) line("Discount:", `- ${fmtEtb(params.discountEtb)}`);
  if (params.taxEtb > 0) line("Tax:", fmtEtb(params.taxEtb));
  line("Total:", fmtEtb(params.totalEtb), true);
  line("Amount Paid:", fmtEtb(params.paidEtb));
  line("Balance Due:", fmtEtb(params.balanceEtb), true);

  if (params.footerText) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(params.footerText, 105, 282, { align: "center" });
  }

  doc.save(`${params.invoiceNumber}.pdf`);
}

export function downloadReceiptPdf(params: {
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  receiptNumber: string;
  referenceRecordNumber: string;
  paidAt: string;
  method: string;
  paymentReference?: string | null;
  patientName: string;
  patientCode: string;
  patientPhone?: string;
  dentistName?: string | null;
  receivedByName?: string | null;
  items: { description: string; toothRef?: string | null; quantity: number; unitPrice: number; lineTotal: number }[];
  amountPaidEtb: number;
  totalChargeEtb: number;
  remainingBalanceEtb: number;
  isRefund?: boolean;
  isReversal?: boolean;
  footerText?: string | null;
}) {
  const doc = new jsPDF();

  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(params.clinicName || "Fenan Dental Clinic", 14, 15);
  doc.setFontSize(9);
  doc.text(params.clinicAddress || "Goro Adebabay, Addis Ababa, Ethiopia", 14, 22);
  doc.text(`Tel: ${params.clinicPhone || "+251 912 819 999"}`, 14, 28);

  doc.setFontSize(13);
  const title = params.isReversal
    ? "PAYMENT REVERSAL"
    : params.isRefund
    ? "REFUND RECEIPT"
    : "PAYMENT RECEIPT";
  doc.text(title, 196, 15, { align: "right" });
  doc.setFontSize(10);
  doc.text(params.receiptNumber, 196, 22, { align: "right" });
  doc.text(`Paid via: ${params.method.replace(/_/g, " ")}`, 196, 28, { align: "right" });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(`Patient: ${params.patientName} (${params.patientCode})`, 14, 44);
  if (params.patientPhone) doc.text(`Phone: ${params.patientPhone}`, 14, 50);
  if (params.dentistName) doc.text(`Dentist: ${params.dentistName}`, 14, 56);

  doc.text(`Date: ${new Date(params.paidAt).toLocaleString()}`, 196, 44, { align: "right" });
  doc.text(`Record: ${params.referenceRecordNumber}`, 196, 50, { align: "right" });
  if (params.paymentReference) {
    doc.text(`Payment Ref: ${params.paymentReference}`, 196, 56, { align: "right" });
  }

  autoTable(doc, {
    startY: 64,
    head: [["Service / Procedure", "Tooth", "Qty", "Amount"]],
    body: params.items.map((it) => [
      it.description,
      it.toothRef || "—",
      String(it.quantity),
      fmtEtb(it.lineTotal),
    ]),
    headStyles: { fillColor: [11, 99, 206] },
    styles: { fontSize: 9.5 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 115;
  let y = finalY + 12;
  const line = (label: string, val: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(bold ? 11 : 10);
    doc.text(label, 120, y);
    doc.text(val, 196, y, { align: "right" });
    y += 7;
  };
  line("Total Charge:", fmtEtb(params.totalChargeEtb));
  line("Payment Method:", params.method.replace(/_/g, " "));
  line(
    params.isReversal ? "Amount Reversed:" : params.isRefund ? "Amount Refunded:" : "Amount Paid:",
    fmtEtb(params.amountPaidEtb),
    true
  );
  line("Remaining Balance:", fmtEtb(params.remainingBalanceEtb), true);

  if (params.receivedByName) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Recorded by: ${params.receivedByName}`, 14, y + 6);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    params.footerText || "Thank you for trusting Fenan Dental Clinic with your oral health.",
    105,
    282,
    { align: "center" }
  );

  doc.save(`${params.receiptNumber}.pdf`);
}

export function downloadPrescriptionPdf(params: {
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  patientName: string;
  patientCode: string;
  patientPhone?: string | null;
  patientDob?: string | null;
  allergies?: string | null;
  prescriptions: {
    medication: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string | null;
    issuedAt: string;
    prescriberName: string;
    prescriberSpecialty?: string | null;
  }[];
  filename?: string;
}) {
  const doc = new jsPDF();

  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(params.clinicName || "Fenan Dental Clinic", 14, 15);
  doc.setFontSize(9);
  doc.text(params.clinicAddress || "Goro Adebabay, Addis Ababa, Ethiopia", 14, 22);
  doc.text(`Tel: ${params.clinicPhone || "+251 912 819 999"}`, 14, 28);

  doc.setFontSize(15);
  doc.text("PRESCRIPTION (Rx)", 196, 17, { align: "right" });
  doc.setFontSize(9.5);
  doc.text(`Issued: ${new Date().toLocaleDateString()}`, 196, 25, { align: "right" });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont("helvetica", "bold");
  doc.text(`Patient: ${params.patientName} (${params.patientCode})`, 14, 44);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const metaParts: string[] = [];
  if (params.patientPhone) metaParts.push(`Phone: ${params.patientPhone}`);
  if (params.patientDob) metaParts.push(`DOB: ${params.patientDob}`);
  if (metaParts.length > 0) doc.text(metaParts.join("  ·  "), 14, 50);

  if (params.allergies) {
    doc.setTextColor(185, 28, 28);
    doc.setFont("helvetica", "bold");
    doc.text(`Allergies / Alerts: ${params.allergies}`, 14, 56);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
  }

  autoTable(doc, {
    startY: params.allergies ? 63 : 56,
    head: [["Medication", "Dosage", "Frequency", "Duration", "Instructions", "Prescriber & Date"]],
    body: params.prescriptions.map((rx) => [
      rx.medication,
      rx.dosage,
      rx.frequency,
      rx.duration,
      rx.instructions || "Take as directed",
      `${rx.prescriberName}\n${new Date(rx.issuedAt).toLocaleDateString()}`,
    ]),
    headStyles: { fillColor: [11, 99, 206] },
    styles: { fontSize: 9, cellPadding: 3 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;
  const sigY = Math.min(255, finalY + 26);
  const lastRx = params.prescriptions[0];
  doc.setFontSize(9.5);
  doc.text("Prescriber Signature: ____________________________", 14, sigY);
  if (lastRx) {
    doc.text(
      `${lastRx.prescriberName}${lastRx.prescriberSpecialty ? ` (${lastRx.prescriberSpecialty})` : ""}`,
      14,
      sigY + 6
    );
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Fenan Dental Clinic · Confidential Clinical Prescription", 105, 284, {
    align: "center",
  });

  const safeCode = params.patientCode.replace(/[^A-Za-z0-9_-]/g, "");
  doc.save(params.filename || `Prescription-${safeCode}.pdf`);
}

export function downloadPatientRecordPdf(params: {
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  patient: {
    patientCode: string;
    fullName: string;
    phone: string;
    email?: string | null;
    dateOfBirth?: string | null;
    gender?: string | null;
    address?: string | null;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
    medicalHistory?: string | null;
    allergies?: string | null;
    currentMedications?: string | null;
    medicalAlerts?: string | null;
    dentalHistory?: string | null;
    toothRecords: { fdiNumber: number; surfaces?: string | null; category: string; condition: string; notes?: string | null; recordedAt: string }[];
    visits: { visitDate: string; chiefComplaint?: string | null; diagnosis?: string | null; treatmentPerformed?: string | null; followUpInstructions?: string | null; status: string; dentist: { fullName: string } }[];
    perioEntries: { fdiNumber: number; probingDepths: string; bleedingOnProbing: boolean; mobility: number; recordedAt: string }[];
    treatmentPlans: { title: string; procedureName: string; estimatedCostEtb: number; status: string }[];
    prescriptions: { medication: string; dosage: string; frequency: string; duration: string; issuedAt: string; prescriber: { fullName: string } }[];
    appointments: { serviceName: string; scheduledStart: string; status: string; dentist?: { fullName: string } | null }[];
    invoices: { invoiceNumber: string; totalEtb: number; paidEtb: number; balanceEtb: number; status: string }[];
  };
}) {
  const { patient } = params;
  const doc = new jsPDF();

  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(params.clinicName || "Fenan Dental Clinic", 14, 14);
  doc.setFontSize(9);
  doc.text(params.clinicAddress || "Goro Adebabay, Addis Ababa, Ethiopia", 14, 21);
  doc.text(`Tel: ${params.clinicPhone || "+251 912 819 999"}`, 14, 27);

  doc.setFontSize(13);
  doc.text("COMPLETE PATIENT RECORD", 196, 15, { align: "right" });
  doc.setFontSize(10);
  doc.text(patient.patientCode, 196, 22, { align: "right" });
  doc.text(`Printed ${new Date().toLocaleDateString()}`, 196, 27, { align: "right" });

  doc.setTextColor(15, 23, 42);
  autoTable(doc, {
    startY: 38,
    head: [["Patient Profile & Medical Background", "Details"]],
    body: [
      ["Full Name", patient.fullName],
      ["Patient ID / Phone", `${patient.patientCode} · ${patient.phone}`],
      ["Gender / DOB", `${patient.gender || "—"} · ${patient.dateOfBirth || "—"}`],
      ["Email / Address", `${patient.email || "—"} · ${patient.address || "—"}`],
      [
        "Emergency Contact",
        patient.emergencyContactName
          ? `${patient.emergencyContactName} (${patient.emergencyContactPhone || ""})`
          : "—",
      ],
      ["Allergies", patient.allergies || "None recorded"],
      ["Medical Alerts", patient.medicalAlerts || "None recorded"],
      ["Current Medications", patient.currentMedications || "None recorded"],
      ["Medical History", patient.medicalHistory || "None recorded"],
      ["Dental History", patient.dentalHistory || "None recorded"],
    ],
    headStyles: { fillColor: [10, 37, 64] },
    styles: { fontSize: 8.5 },
  });

  const getY = () =>
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 90) + 7;

  if (patient.prescriptions.length > 0) {
    autoTable(doc, {
      startY: getY(),
      head: [["Prescriptions", "Dosage", "Frequency", "Duration", "Prescriber / Date"]],
      body: patient.prescriptions.map((rx) => [
        rx.medication,
        rx.dosage,
        rx.frequency,
        rx.duration,
        `${rx.prescriber.fullName} (${new Date(rx.issuedAt).toLocaleDateString()})`,
      ]),
      headStyles: { fillColor: [11, 99, 206] },
      styles: { fontSize: 8.5 },
    });
  }

  if (patient.visits.length > 0) {
    autoTable(doc, {
      startY: getY(),
      head: [["Visit Date", "Clinician", "Chief Complaint / Diagnosis", "Treatment", "Status"]],
      body: patient.visits.map((v) => [
        new Date(v.visitDate).toLocaleDateString(),
        v.dentist.fullName,
        [v.chiefComplaint, v.diagnosis].filter(Boolean).join(" — ") || "—",
        v.treatmentPerformed || "—",
        v.status,
      ]),
      headStyles: { fillColor: [10, 37, 64] },
      styles: { fontSize: 8.5 },
    });
  }

  if (patient.toothRecords.length > 0) {
    autoTable(doc, {
      startY: getY(),
      head: [["FDI Tooth", "Category", "Condition", "Surfaces", "Notes"]],
      body: patient.toothRecords.map((tr) => [
        `#${tr.fdiNumber}`,
        tr.category,
        tr.condition,
        tr.surfaces || "—",
        tr.notes || "—",
      ]),
      headStyles: { fillColor: [11, 99, 206] },
      styles: { fontSize: 8.5 },
    });
  }

  if (patient.treatmentPlans.length > 0) {
    autoTable(doc, {
      startY: getY(),
      head: [["Treatment Plan", "Procedure", "Est. Cost", "Status"]],
      body: patient.treatmentPlans.map((tp) => [
        tp.title,
        tp.procedureName,
        fmtEtb(Number(tp.estimatedCostEtb)),
        tp.status,
      ]),
      headStyles: { fillColor: [10, 37, 64] },
      styles: { fontSize: 8.5 },
    });
  }

  if (patient.invoices.length > 0) {
    autoTable(doc, {
      startY: getY(),
      head: [["Billing Ref", "Total", "Paid", "Balance", "Status"]],
      body: patient.invoices.map((inv) => [
        inv.invoiceNumber,
        fmtEtb(Number(inv.totalEtb)),
        fmtEtb(Number(inv.paidEtb)),
        fmtEtb(Number(inv.balanceEtb)),
        inv.status,
      ]),
      headStyles: { fillColor: [11, 99, 206] },
      styles: { fontSize: 8.5 },
    });
  }

  doc.save(`${patient.patientCode}-Complete-Record.pdf`);
}

export function downloadLabOrderPdf(params: {
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  caseNumber: string;
  caseType: string;
  procedure: string;
  teeth?: string | null;
  shade?: string | null;
  priority: string;
  laboratoryName: string;
  submissionDate: string;
  expectedDelivery?: string | null;
  patientName: string;
  patientCode: string;
  dentistName: string;
  clinicalInstructions?: string | null;
  laboratoryNotes?: string | null;
}) {
  const doc = new jsPDF();
  doc.setFillColor(10, 37, 64);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(params.clinicName || "Fenan Dental Clinic", 14, 15);
  doc.setFontSize(9);
  doc.text(params.clinicAddress || "Goro Adebabay, Addis Ababa, Ethiopia", 14, 22);
  doc.text(`Tel: ${params.clinicPhone || "+251 912 819 999"}`, 14, 28);

  doc.setFontSize(13);
  doc.text("DENTAL LAB WORK ORDER", 196, 15, { align: "right" });
  doc.setFontSize(10);
  doc.text(params.caseNumber, 196, 22, { align: "right" });
  doc.text(`Priority: ${params.priority}`, 196, 28, { align: "right" });

  doc.setTextColor(15, 23, 42);
  autoTable(doc, {
    startY: 42,
    head: [["Laboratory Prescription Field", "Specification"]],
    body: [
      ["Case Number", params.caseNumber],
      ["Partner Laboratory", params.laboratoryName],
      ["Patient", `${params.patientName} (${params.patientCode})`],
      ["Ordering Dentist", params.dentistName],
      ["Case Type", params.caseType.replace(/_/g, " ")],
      ["Procedure / Restoration", params.procedure],
      ["Teeth / Arch", params.teeth || "—"],
      ["Shade (VITA)", params.shade || "—"],
      ["Submission Date", params.submissionDate],
      ["Expected Delivery Date", params.expectedDelivery || "Standard turnaround"],
      ["Clinical Instructions", params.clinicalInstructions || "None specified"],
      ["Laboratory Notes", params.laboratoryNotes || "—"],
    ],
    headStyles: { fillColor: [11, 99, 206] },
    styles: { fontSize: 9.5, cellPadding: 3 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 150;
  doc.setFontSize(9.5);
  doc.text(`Ordering Dentist Signature: ________________________ (${params.dentistName})`, 14, finalY + 20);
  doc.text("Lab Quality Check Signature: ________________________", 14, finalY + 32);

  doc.save(`${params.caseNumber}-Lab-Work-Order.pdf`);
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
      styles: { fontSize: 8.5 },
    });
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated ${new Date().toLocaleString()}`, 14, 287);
  doc.save(params.filename);
}
