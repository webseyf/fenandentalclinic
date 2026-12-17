"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  Modal,
  PageHeader,
  SearchableSelect,
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";
import { downloadReceiptPdf } from "@/lib/pdf-export";

interface InvoiceItemRow {
  id: string;
  serviceId?: string | null;
  description: string;
  toothRef: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface PaymentRow {
  id: string;
  receiptNumber: string;
  amountEtb: number;
  method: string;
  referenceNumber: string | null;
  paidAt: string;
  isRefund: boolean;
  isReversal: boolean;
  isReversed: boolean;
  receivedBy?: { fullName: string };
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  subtotalEtb: number;
  discountEtb: number;
  discountReason: string | null;
  taxEtb: number;
  totalEtb: number;
  paidEtb: number;
  balanceEtb: number;
  status: string;
  issuedAt: string;
  dentistId?: string | null;
  dentist?: { id: string; fullName: string } | null;
  patient: { id: string; patientCode: string; fullName: string; phone: string };
  items: InvoiceItemRow[];
  payments: PaymentRow[];
}

interface ExpenseRow {
  id: string;
  expenseNumber: string;
  description: string;
  amountEtb: number;
  method: string;
  expenseDate: string;
  supplierOrRecipient: string | null;
  referenceNumber: string | null;
  attachmentKey: string | null;
  status: string;
  category: { id: string; name: string };
  recordedBy: { fullName: string };
}

interface ClosingRow {
  id: string;
  closingNumber: string;
  closingDate: string;
  openingBalanceEtb: number;
  cashReceiptsEtb: number;
  cashRefundsEtb: number;
  cashExpensesEtb: number;
  expectedClosingEtb: number;
  actualCountedEtb: number;
  varianceEtb: number;
  notes: string | null;
  closedAt: string;
  closedBy: { fullName: string };
}

interface FinSummary {
  totalInvoicedEtb: number;
  totalPaymentsReceivedEtb: number;
  grossPaymentsEtb: number;
  totalRefundsEtb: number;
  totalOutstandingEtb: number;
  totalExpensesEtb: number;
  netOperatingIncomeEtb: number;
  dailyCollectedEtb: number;
  monthlyCollectedEtb: number;
  yearlyCollectedEtb: number;
  paymentMethodBreakdown: { name: string; amountEtb: number }[];
  revenueByDentist: { name: string; amountEtb: number }[];
  revenueByService: { name: string; amountEtb: number }[];
}

interface FinAuditRow {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  referenceNumber: string | null;
  amountEtb: number | null;
  previousValue: string | null;
  newValue: string | null;
  createdAt: string;
}

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "TELEBIRR", label: "Telebirr" },
  { value: "CBE_BIRR", label: "CBE Birr" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "POS_CARD", label: "POS Card" },
];

const fmtEtb = (n: number) =>
  `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function BillingPage() {
  const [tab, setTab] = useState<"records" | "dashboard" | "expenses" | "closing" | "audit">(
    "records"
  );
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [patients, setPatients] = useState<
    { id: string; patientCode: string; fullName: string; phone?: string }[]
  >([]);
  const [services, setServices] = useState<
    { id: string; nameEn: string; defaultPriceEtb: number }[]
  >([]);
  const [dentists, setDentists] = useState<{ id: string; fullName: string }[]>([]);
  const [summary, setSummary] = useState<FinSummary | null>(null);
  const [clinicSettings, setClinicSettings] = useState<{
    clinicName: string;
    phone: string;
    address: string;
    taxRatePercent: number;
    taxLabel: string | null;
    receiptFooterText: string | null;
  } | null>(null);
  const [finLogs, setFinLogs] = useState<FinAuditRow[]>([]);

  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [expCategories, setExpCategories] = useState<{ id: string; name: string }[]>([]);
  const [expSearch, setExpSearch] = useState("");

  const [closingSummary, setClosingSummary] = useState<{
    suggestedOpeningEtb: number;
    cashReceiptsEtb: number;
    cashRefundsEtb: number;
    cashExpensesEtb: number;
  } | null>(null);
  const [closings, setClosings] = useState<ClosingRow[]>([]);

  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [recSearch, setRecSearch] = useState("");
  const [recStatusFilter, setRecStatusFilter] = useState("");
  const [recMethodFilter, setRecMethodFilter] = useState("");

  // Fast 1-Step Record Payment & Print Modal
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [dentistId, setDentistId] = useState("");
  const [lineItems, setLineItems] = useState<
    { serviceId: string; description: string; toothRef: string; quantity: number; unitPrice: number }[]
  >([{ serviceId: "", description: "Teeth Cleaning", toothRef: "", quantity: 1, unitPrice: 2200 }]);
  const [discountEtb, setDiscountEtb] = useState(0);
  const [discountReason, setDiscountReason] = useState("");
  const [payTiming, setPayTiming] = useState<"FULL" | "PARTIAL" | "UNPAID">("FULL");
  const [quickPayMethod, setQuickPayMethod] = useState("CASH");
  const [quickPayAmount, setQuickPayAmount] = useState("");
  const [quickPayRef, setQuickPayRef] = useState("");
  const [quickPayNotes, setQuickPayNotes] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);

  // Collect Remaining Balance / Refund Modal
  const [payTarget, setPayTarget] = useState<InvoiceRow | null>(null);
  const [isRefund, setIsRefund] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("CASH");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [processingPay, setProcessingPay] = useState(false);

  // Printable Receipt Modal
  const [receiptView, setReceiptView] = useState<{
    invoice: InvoiceRow;
    payment: PaymentRow;
  } | null>(null);

  // Expense form
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expCategoryId, setExpCategoryId] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState("CASH");
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expSupplier, setExpSupplier] = useState("");
  const [expRef, setExpRef] = useState("");
  const [expFile, setExpFile] = useState<File | null>(null);
  const [savingExp, setSavingExp] = useState(false);

  // Closing form
  const [closingDate, setClosingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [openingBalance, setOpeningBalance] = useState("0");
  const [actualCounted, setActualCounted] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  const [savingClosing, setSavingClosing] = useState(false);

  async function loadAll(selectedClosingDate = closingDate) {
    const [bRes, eRes, cRes] = await Promise.all([
      fetch("/api/app/billing"),
      fetch("/api/app/expenses"),
      fetch(`/api/app/cash-closing?date=${selectedClosingDate}`),
    ]);
    if (bRes.ok) {
      const bd = await bRes.json();
      setInvoices(bd.invoices || []);
      setPatients(bd.patients || []);
      setServices(bd.services || []);
      setDentists(bd.dentists || []);
      setSummary(bd.summary || null);
      setClinicSettings(bd.clinicSettings || null);
      setFinLogs(bd.financialLogs || []);
    }
    if (eRes.ok) {
      const ed = await eRes.json();
      setExpenses(ed.expenses || []);
      setExpCategories(ed.categories || []);
      if (!expCategoryId && ed.categories?.length) {
        setExpCategoryId(ed.categories[0].id);
      }
    }
    if (cRes.ok) {
      const cd = await cRes.json();
      setClosingSummary(cd.summary || null);
      setClosings(cd.closings || []);
      if (cd.summary) {
        setOpeningBalance(String(cd.summary.suggestedOpeningEtb));
      }
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadAll();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patientOptions = useMemo(
    () =>
      patients.map((p) => ({
        value: p.id,
        label: p.fullName,
        sublabel: `${p.patientCode}${p.phone ? ` · ${p.phone}` : ""}`,
      })),
    [patients]
  );

  const dentistOptions = useMemo(
    () => dentists.map((d) => ({ value: d.id, label: d.fullName })),
    [dentists]
  );

  function openQuickRecordModal() {
    setPatientId(patients[0]?.id || "");
    setDentistId("");
    const firstSvc = services[0];
    setLineItems([
      {
        serviceId: firstSvc?.id || "",
        description: firstSvc?.nameEn || "Dental Consultation",
        toothRef: "",
        quantity: 1,
        unitPrice: firstSvc?.defaultPriceEtb ?? 800,
      },
    ]);
    setDiscountEtb(0);
    setDiscountReason("");
    setPayTiming("FULL");
    setQuickPayMethod("CASH");
    setQuickPayAmount("");
    setQuickPayRef("");
    setQuickPayNotes("");
    setRecordModalOpen(true);
  }

  const netCharge = useMemo(() => {
    const sub = lineItems.reduce(
      (s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
      0
    );
    return Math.max(0, sub - (Number(discountEtb) || 0));
  }, [lineItems, discountEtb]);

  async function submitQuickRecord(e: React.FormEvent, openReceiptAfter = true) {
    e.preventDefault();
    if (!patientId) {
      setAlert({ type: "error", message: "Please select a patient first." });
      return;
    }
    setSavingRecord(true);
    setAlert(null);
    try {
      const idempotencyKey = `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const immediatePayment =
        payTiming === "UNPAID"
          ? null
          : {
              method: quickPayMethod,
              amountEtb: payTiming === "PARTIAL" ? Number(quickPayAmount) : netCharge,
              referenceNumber: quickPayRef,
              notes: quickPayNotes,
              idempotencyKey,
            };

      const res = await fetch("/api/app/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          dentistId: dentistId || undefined,
          items: lineItems,
          discountEtb,
          discountReason,
          isDraft: false,
          notes: quickPayNotes,
          immediatePayment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save payment record");

      setRecordModalOpen(false);
      await loadAll();

      if (data.payment && openReceiptAfter) {
        setReceiptView({ invoice: data.invoice, payment: data.payment });
      }
      setAlert({
        type: "success",
        message: data.payment
          ? `Payment ${data.payment.receiptNumber} (${quickPayMethod.replace(/_/g, " ")}) recorded!`
          : `Record ${data.invoice.invoiceNumber} saved with pending balance.`,
      });
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save record",
      });
    } finally {
      setSavingRecord(false);
    }
  }

  async function submitFollowUpPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    setProcessingPay(true);
    setAlert(null);
    try {
      const idempotencyKey = `${payTarget.id}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      const res = await fetch("/api/app/billing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: payTarget.id,
          amountEtb: payAmount,
          method: payMethod,
          referenceNumber: payRef,
          isRefund,
          notes: payNotes,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Transaction failed");
      setPayTarget(null);
      setPayRef("");
      setPayNotes("");
      await loadAll();
      if (data.updatedInvoice && data.payment) {
        setReceiptView({ invoice: data.updatedInvoice, payment: data.payment });
      }
      setAlert({
        type: "success",
        message: `${isRefund ? "Refund" : "Payment"} ${data.payment.receiptNumber} (${payMethod.replace(
          /_/g,
          " "
        )}) recorded.`,
      });
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Payment failed",
      });
    } finally {
      setProcessingPay(false);
    }
  }

  async function reversePayment(paymentId: string) {
    setAlert(null);
    const res = await fetch("/api/app/billing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reverse", paymentId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Reversal failed" });
      return;
    }
    setAlert({
      type: "success",
      message: `Created offsetting reversal ${data.reversal.receiptNumber}. Audit trail preserved.`,
    });
    loadAll();
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    setSavingExp(true);
    setAlert(null);
    try {
      let res: Response;
      if (expFile) {
        const fd = new FormData();
        fd.append("categoryId", expCategoryId);
        fd.append("description", expDesc);
        fd.append("amountEtb", expAmount);
        fd.append("method", expMethod);
        fd.append("expenseDate", expDate);
        fd.append("supplierOrRecipient", expSupplier);
        fd.append("referenceNumber", expRef);
        fd.append("receipt", expFile);
        res = await fetch("/api/app/expenses", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/app/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId: expCategoryId,
            description: expDesc,
            amountEtb: expAmount,
            method: expMethod,
            expenseDate: expDate,
            supplierOrRecipient: expSupplier,
            referenceNumber: expRef,
          }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record expense");
      setExpModalOpen(false);
      setExpDesc("");
      setExpAmount("");
      setExpSupplier("");
      setExpRef("");
      setExpFile(null);
      setAlert({ type: "success", message: `Expense ${data.expense.expenseNumber} saved.` });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Expense failed",
      });
    } finally {
      setSavingExp(false);
    }
  }

  async function updateExpenseStatus(id: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch("/api/app/expenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setAlert({ type: "success", message: `Expense ${status.toLowerCase()}.` });
      loadAll();
    }
  }

  async function submitCashClosing(e: React.FormEvent) {
    e.preventDefault();
    setSavingClosing(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/cash-closing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          closingDate,
          openingBalanceEtb: openingBalance,
          actualCountedEtb: actualCounted,
          notes: closingNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Closing failed");
      setActualCounted("");
      setClosingNotes("");
      setAlert({
        type: "success",
        message: `Cash closing ${data.closing.closingNumber} recorded (Variance: ${fmtEtb(
          data.closing.varianceEtb
        )}).`,
      });
      loadAll(closingDate);
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Cash closing failed",
      });
    } finally {
      setSavingClosing(false);
    }
  }

  const expectedCashClosing = closingSummary
    ? Number(openingBalance || 0) +
      closingSummary.cashReceiptsEtb -
      closingSummary.cashRefundsEtb -
      closingSummary.cashExpensesEtb
    : 0;
  const liveVariance = actualCounted !== "" ? Number(actualCounted) - expectedCashClosing : 0;

  const filteredRecords = useMemo(() => {
    return invoices.filter((inv) => {
      if (inv.status === "VOID") return false;
      if (recStatusFilter && inv.status !== recStatusFilter) return false;
      if (recMethodFilter && !inv.payments.some((p) => p.method === recMethodFilter)) return false;
      if (recSearch.trim()) {
        const q = recSearch.toLowerCase();
        const matchesPatient =
          inv.patient.fullName.toLowerCase().includes(q) ||
          inv.patient.patientCode.toLowerCase().includes(q) ||
          inv.patient.phone.toLowerCase().includes(q);
        const matchesRef =
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.payments.some(
            (p) =>
              p.receiptNumber.toLowerCase().includes(q) ||
              (p.referenceNumber && p.referenceNumber.toLowerCase().includes(q))
          );
        const matchesItem = inv.items.some((it) => it.description.toLowerCase().includes(q));
        return matchesPatient || matchesRef || matchesItem;
      }
      return true;
    });
  }, [invoices, recStatusFilter, recMethodFilter, recSearch]);

  const filteredExpenses = useMemo(() => {
    if (!expSearch.trim()) return expenses;
    const q = expSearch.toLowerCase();
    return expenses.filter(
      (e) =>
        e.expenseNumber.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.category.name.toLowerCase().includes(q) ||
        (e.supplierOrRecipient && e.supplierOrRecipient.toLowerCase().includes(q))
    );
  }, [expenses, expSearch]);

  function triggerReceiptDownload(inv: InvoiceRow, p: PaymentRow) {
    downloadReceiptPdf({
      clinicName: clinicSettings?.clinicName,
      clinicPhone: clinicSettings?.phone,
      clinicAddress: clinicSettings?.address,
      receiptNumber: p.receiptNumber,
      referenceRecordNumber: inv.invoiceNumber,
      paidAt: p.paidAt,
      method: p.method,
      paymentReference: p.referenceNumber,
      patientName: inv.patient.fullName,
      patientCode: inv.patient.patientCode,
      patientPhone: inv.patient.phone,
      dentistName: inv.dentist?.fullName,
      receivedByName: p.receivedBy?.fullName,
      items: inv.items,
      amountPaidEtb: p.amountEtb,
      totalChargeEtb: inv.totalEtb,
      remainingBalanceEtb: inv.balanceEtb,
      isRefund: p.isRefund,
      isReversal: p.isReversal,
      footerText: clinicSettings?.receiptFooterText,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Clinic Finances (ETB)"
        subtitle="Fast one-step payment recording with payment method tracking, instant receipt printing, expenses, and daily cash closing."
        actions={
          <>
            <Button variant="secondary" onClick={() => setExpModalOpen(true)}>
              <Plus className="h-4 w-4" /> Record Expense
            </Button>
            <Button onClick={openQuickRecordModal}>
              <CreditCard className="h-4 w-4" /> Record Payment
            </Button>
          </>
        }
      />

      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Quick Summary Strip */}
      {summary && (
        <div className="no-print grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Collected Today
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-700">
              {fmtEtb(summary.dailyCollectedEtb)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              This Month Collected
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[#0A2540]">
              {fmtEtb(summary.monthlyCollectedEtb)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Pending Balances
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-amber-700">
              {fmtEtb(summary.totalOutstandingEtb)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#0A2540] bg-[#0A2540] p-4 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Net Operating Cash
            </p>
            <p className="mt-1 font-mono text-xl font-bold">
              {fmtEtb(summary.netOperatingIncomeEtb)}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "records", label: `Payments & Receipts (${invoices.length})` },
          { key: "dashboard", label: "Financial Summary" },
          { key: "expenses", label: `Expenses (${expenses.length})` },
          { key: "closing", label: "Daily Cash Closing" },
          { key: "audit", label: "Audit Trail" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${
              tab === t.key
                ? "bg-[#0B63CE] text-white shadow-sm"
                : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. PAYMENTS & RECEIPTS (PRIMARY STREAMLINED WORKFLOW) */}
      {tab === "records" && (
        <div className="space-y-4">
          <div className="no-print grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-12">
            <div className="sm:col-span-6 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3.5 py-2.5">
              <Search className="h-4 w-4 text-[#475569]" />
              <input
                type="search"
                placeholder="Search patient name, code, phone, service, or receipt #..."
                value={recSearch}
                onChange={(e) => setRecSearch(e.target.value)}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={recMethodFilter}
                onChange={(e) => setRecMethodFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">All Payment Methods</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    Paid via {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                value={recStatusFilter}
                onChange={(e) => setRecStatusFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">All Payment Statuses</option>
                <option value="PAID">Paid in Full</option>
                <option value="PARTIAL">Partial Payment</option>
                <option value="UNPAID">Balance Due</option>
                <option value="REFUNDED">Refunded</option>
              </select>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="No payment records match"
              description="Click 'Record Payment' above to log a patient payment and print their receipt in one step."
              action={
                <Button onClick={openQuickRecordModal}>
                  <Plus className="h-4 w-4" /> Record First Payment
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredRecords.map((inv) => {
                const latestPay = inv.payments.find((p) => !p.isReversal && !p.isRefund);
                return (
                  <div
                    key={inv.id}
                    className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-sm space-y-3 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-base text-[#0A2540]">
                            {inv.patient.fullName}
                          </span>
                          <Badge tone="blue">{inv.patient.patientCode}</Badge>
                          <span className="text-xs font-mono text-[#64748B]">
                            {inv.invoiceNumber}
                          </span>
                          {latestPay && (
                            <Badge tone="navy">
                              <CreditCard className="h-3 w-3" /> Paid via{" "}
                              {latestPay.method.replace(/_/g, " ")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-[#64748B]">
                          {new Date(inv.issuedAt).toLocaleString()}
                          {inv.dentist ? ` · Dentist: ${inv.dentist.fullName}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            inv.status === "PAID"
                              ? "green"
                              : inv.status === "PARTIAL"
                              ? "blue"
                              : inv.status === "REFUNDED"
                              ? "neutral"
                              : "red"
                          }
                        >
                          {inv.status}
                        </Badge>

                        {latestPay && (
                          <>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setReceiptView({ invoice: inv, payment: latestPay })}
                            >
                              <Printer className="h-3.5 w-3.5" /> Print Receipt
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => triggerReceiptDownload(inv, latestPay)}
                            >
                              <Download className="h-3.5 w-3.5" /> PDF
                            </Button>
                          </>
                        )}

                        {inv.balanceEtb > 0 && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPayTarget(inv);
                              setIsRefund(false);
                              setPayAmount(inv.balanceEtb);
                            }}
                          >
                            Collect Balance ({fmtEtb(inv.balanceEtb)})
                          </Button>
                        )}

                        {inv.paidEtb > 0 && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setPayTarget(inv);
                              setIsRefund(true);
                              setPayAmount(inv.paidEtb);
                            }}
                          >
                            Refund
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs text-[#475569]">
                      {inv.items.map((it) => (
                        <span key={it.id} className="rounded-lg bg-[#F7F9FC] border border-[#E2E8F0] px-3 py-1">
                          {it.description} × {it.quantity} —{" "}
                          <strong className="font-mono text-[#0A2540]">
                            {fmtEtb(it.lineTotal)}
                          </strong>
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F1F5F9] pt-2.5 text-xs">
                      <div className="flex flex-wrap gap-5 font-mono text-[#475569]">
                        <span>Charge: {fmtEtb(inv.totalEtb)}</span>
                        <span className="font-semibold text-emerald-700">
                          Paid: {fmtEtb(inv.paidEtb)}
                        </span>
                        {inv.balanceEtb > 0 && (
                          <span className="font-bold text-amber-700">
                            Balance Due: {fmtEtb(inv.balanceEtb)}
                          </span>
                        )}
                      </div>

                      {inv.payments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {inv.payments.map((p) => (
                            <div
                              key={p.id}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => setReceiptView({ invoice: inv, payment: p })}
                                className="inline-flex items-center gap-1 font-medium text-[#0A2540] hover:text-[#0B63CE] cursor-pointer"
                              >
                                <Printer className="h-3 w-3 text-[#0B63CE]" />
                                {p.receiptNumber} · {fmtEtb(p.amountEtb)} ({p.method.replace(/_/g, " ")})
                                {p.referenceNumber ? ` · #${p.referenceNumber}` : ""}
                              </button>
                              {!p.isReversal && !p.isReversed && (
                                <button
                                  type="button"
                                  onClick={() => reversePayment(p.id)}
                                  title="Reverse this payment"
                                  className="ml-1 rounded px-1.5 py-0.5 text-[11px] text-[#D9232E] hover:bg-red-50 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3 inline" /> Reverse
                                </button>
                              )}
                              {p.isReversed && (
                                <span className="text-[11px] text-slate-400">(Reversed)</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. FINANCIAL SUMMARY */}
      {tab === "dashboard" && summary && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold text-[#475569]">Total Charges Recorded</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#0A2540]">
                {fmtEtb(summary.totalInvoicedEtb)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold text-[#475569]">Net Payments Collected</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700">
                {fmtEtb(summary.totalPaymentsReceivedEtb)}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Refunds/reversals: {fmtEtb(summary.totalRefundsEtb)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold text-[#475569]">Approved Expenses</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#D9232E]">
                {fmtEtb(summary.totalExpensesEtb)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold text-[#475569]">Year-to-Date Collected</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#0B63CE]">
                {fmtEtb(summary.yearlyCollectedEtb)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 text-sm">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#0A2540]">
                <Wallet className="h-4 w-4 text-[#0B63CE]" /> Payments by Method
              </div>
              {summary.paymentMethodBreakdown.map((m) => (
                <div key={m.name} className="flex justify-between border-b border-[#F1F5F9] py-2">
                  <span>{m.name.replace(/_/g, " ")}</span>
                  <span className="font-mono font-semibold">{fmtEtb(m.amountEtb)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#0A2540]">
                <TrendingUp className="h-4 w-4 text-[#0B63CE]" /> Collections by Dentist
              </div>
              {summary.revenueByDentist.map((d) => (
                <div key={d.name} className="flex justify-between border-b border-[#F1F5F9] py-2">
                  <span>{d.name}</span>
                  <span className="font-mono font-semibold">{fmtEtb(d.amountEtb)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#0A2540]">
                <FileText className="h-4 w-4 text-[#0B63CE]" /> Top Treatments
              </div>
              {summary.revenueByService.map((s) => (
                <div key={s.name} className="flex justify-between border-b border-[#F1F5F9] py-2">
                  <span className="truncate pr-2">{s.name}</span>
                  <span className="font-mono font-semibold shrink-0">{fmtEtb(s.amountEtb)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. EXPENSES */}
      {tab === "expenses" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-2.5">
            <Search className="h-4 w-4 text-[#475569]" />
            <input
              type="search"
              placeholder="Search expense #, description, category, or supplier..."
              value={expSearch}
              onChange={(e) => setExpSearch(e.target.value)}
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          {filteredExpenses.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="No expenses recorded"
              description="Track clinic supplies, lab fees, utilities, payroll, and attach receipts."
              action={<Button onClick={() => setExpModalOpen(true)}>Record First Expense</Button>}
            />
          ) : (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Expense #</th>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Category & Description</th>
                      <th className="px-4 py-3 font-semibold">Method</th>
                      <th className="px-4 py-3 font-semibold">Supplier</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredExpenses.map((e) => (
                      <tr key={e.id} className="hover:bg-[#F7F9FC]">
                        <td className="px-4 py-3 font-mono font-bold text-[#0B63CE]">
                          {e.expenseNumber}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {new Date(e.expenseDate).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#0A2540]">{e.description}</span>
                          <p className="text-xs text-[#64748B]">{e.category.name}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">{e.method.replace(/_/g, " ")}</td>
                        <td className="px-4 py-3">{e.supplierOrRecipient || "—"}</td>
                        <td className="px-4 py-3 font-mono font-semibold text-[#D9232E]">
                          {fmtEtb(e.amountEtb)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              e.status === "APPROVED"
                                ? "green"
                                : e.status === "REJECTED"
                                ? "red"
                                : "amber"
                            }
                          >
                            {e.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5">
                          {e.attachmentKey && (
                            <a
                              href={`/api/app/expenses/${e.id}/file`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold text-[#0B63CE] hover:bg-[#EAF2FD]"
                            >
                              Receipt
                            </a>
                          )}
                          {e.status === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => updateExpenseStatus(e.id, "APPROVED")}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => updateExpenseStatus(e.id, "REJECTED")}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. DAILY CASH CLOSING */}
      {tab === "closing" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={submitCashClosing}
            className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 text-sm"
          >
            <h2 className="text-lg font-bold text-[#0A2540]">Daily Cash Reconciliation</h2>
            <div>
              <label className={labelClass}>Closing Date</label>
              <input
                type="date"
                value={closingDate}
                onChange={(e) => {
                  setClosingDate(e.target.value);
                  loadAll(e.target.value);
                }}
                className={inputClass}
              />
            </div>

            {closingSummary && (
              <div className="rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>Opening Float:</span>
                  <strong className="font-mono">{fmtEtb(Number(openingBalance || 0))}</strong>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>+ Cash Receipts ({closingDate}):</span>
                  <strong className="font-mono">{fmtEtb(closingSummary.cashReceiptsEtb)}</strong>
                </div>
                <div className="flex justify-between text-[#D9232E]">
                  <span>− Cash Refunds / Reversals:</span>
                  <strong className="font-mono">{fmtEtb(closingSummary.cashRefundsEtb)}</strong>
                </div>
                <div className="flex justify-between text-[#D9232E]">
                  <span>− Approved Cash Expenses:</span>
                  <strong className="font-mono">{fmtEtb(closingSummary.cashExpensesEtb)}</strong>
                </div>
                <div className="flex justify-between border-t border-[#CBD5E1] pt-2 text-sm font-bold text-[#0A2540]">
                  <span>Expected Drawer Balance:</span>
                  <span className="font-mono">{fmtEtb(expectedCashClosing)}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Opening Balance (ETB)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Actual Counted Cash *</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={actualCounted}
                  onChange={(e) => setActualCounted(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {actualCounted !== "" && (
              <div
                className={`rounded-xl px-4 py-2.5 text-sm font-bold flex justify-between ${
                  Math.abs(liveVariance) < 0.01
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-amber-50 text-amber-900"
                }`}
              >
                <span>Variance:</span>
                <span className="font-mono">{fmtEtb(liveVariance)}</span>
              </div>
            )}

            <div>
              <label className={labelClass}>Closing Notes</label>
              <textarea
                rows={2}
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                placeholder="Note any cash discrepancy or bank deposit slip #"
                className={inputClass}
              />
            </div>

            <Button type="submit" loading={savingClosing} className="w-full">
              Submit Daily Cash Closing
            </Button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0A2540]">Previous Cash Closings</h2>
            {closings.length === 0 ? (
              <p className="text-sm text-[#475569]">No cash closings recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9] text-sm">
                {closings.map((c) => (
                  <div key={c.id} className="py-3 flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#0A2540]">
                        {c.closingNumber} · {c.closingDate}
                      </p>
                      <p className="text-xs text-[#475569]">
                        Closed by {c.closedBy.fullName}
                        {c.notes ? ` · ${c.notes}` : ""}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <p>Expected: {fmtEtb(c.expectedClosingEtb)}</p>
                      <p className="font-bold text-[#0A2540]">
                        Counted: {fmtEtb(c.actualCountedEtb)} (Var: {fmtEtb(c.varianceEtb)})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. AUDIT TRAIL */}
      {tab === "audit" && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Staff Member</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Change Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {finLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-[#0A2540]">{l.actorName}</span>
                      <span className="ml-1 text-xs text-[#64748B]">({l.actorRole})</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="blue">{l.action}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {l.referenceNumber || l.entityId}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {l.amountEtb !== null ? fmtEtb(l.amountEtb) : "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569] max-w-xs truncate">
                      {l.previousValue ? `From ${l.previousValue} → ` : ""}
                      {l.newValue || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FAST 1-STEP RECORD PAYMENT & PRINT RECEIPT MODAL */}
      <Modal
        open={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Record Payment & Print Receipt (ETB)"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={(e) => submitQuickRecord(e, true)} className="space-y-5 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Patient *</label>
              <SearchableSelect
                value={patientId}
                onChange={setPatientId}
                options={patientOptions}
                placeholder="Select patient..."
                searchPlaceholder="Search name, code, or phone..."
              />
            </div>
            <div>
              <label className={labelClass}>Treating Dentist (Optional)</label>
              <SearchableSelect
                value={dentistId}
                onChange={setDentistId}
                options={dentistOptions}
                emptyOptionLabel="Unassigned / General Clinic"
                searchPlaceholder="Search dentist..."
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0A2540]">Treatments / Services Rendered</span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setLineItems((prev) => [
                    ...prev,
                    { serviceId: "", description: "", toothRef: "", quantity: 1, unitPrice: 0 },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Service
              </Button>
            </div>

            {lineItems.map((it, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3 sm:grid-cols-12 items-end"
              >
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Select Clinic Service
                  </label>
                  <select
                    value={it.serviceId}
                    onChange={(e) => {
                      const svc = services.find((s) => s.id === e.target.value);
                      setLineItems((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? {
                                ...row,
                                serviceId: e.target.value,
                                description: svc ? svc.nameEn : row.description,
                                unitPrice: svc ? svc.defaultPriceEtb : row.unitPrice,
                              }
                            : row
                        )
                      );
                    }}
                    className={inputClass}
                  >
                    <option value="">Custom Procedure...</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameEn} ({fmtEtb(s.defaultPriceEtb)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Description *
                  </label>
                  <input
                    type="text"
                    required
                    value={it.description}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r))
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-[#475569] mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, quantity: Number(e.target.value) } : r
                        )
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Price (ETB)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={it.unitPrice}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, unitPrice: Number(e.target.value) } : r
                        )
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-1 text-right">
                  {lineItems.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-[#D9232E]" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Discount (ETB)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={discountEtb}
                onChange={(e) => setDiscountEtb(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Discount Reason (Optional)</label>
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Payment Method ("By Which They Pay") & Timing */}
          <div className="rounded-2xl border border-[#CBD5E1] bg-[#F7F9FC] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#0A2540]">How Is the Patient Paying? *</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: "FULL", label: "Paid in Full Now" },
                  { key: "PARTIAL", label: "Partial Payment" },
                  { key: "UNPAID", label: "Pay Later (Balance Due)" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPayTiming(opt.key as typeof payTiming)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      payTiming === opt.key
                        ? "bg-[#0A2540] text-white"
                        : "bg-white border border-[#CBD5E1] text-[#475569]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {payTiming !== "UNPAID" && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setQuickPayMethod(m.value)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer transition-all ${
                        quickPayMethod === m.value
                          ? "border-[#0B63CE] bg-[#0B63CE] text-white shadow-sm"
                          : "border-[#CBD5E1] bg-white text-[#0A2540] hover:border-[#0B63CE]"
                      }`}
                    >
                      {quickPayMethod === m.value && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {payTiming === "PARTIAL" && (
                    <div>
                      <label className={labelClass}>Amount Paid Now (ETB) *</label>
                      <input
                        type="number"
                        required
                        min={0.01}
                        max={netCharge}
                        step="0.01"
                        value={quickPayAmount}
                        onChange={(e) => setQuickPayAmount(e.target.value)}
                        placeholder={`Max ${netCharge}`}
                        className={inputClass}
                      />
                    </div>
                  )}
                  <div className={payTiming === "PARTIAL" ? "" : "sm:col-span-1"}>
                    <label className={labelClass}>Transfer / Telebirr / Receipt Ref #</label>
                    <input
                      type="text"
                      value={quickPayRef}
                      onChange={(e) => setQuickPayRef(e.target.value)}
                      placeholder="e.g., Telebirr Txn ID / Bank Ref"
                      className={inputClass}
                    />
                  </div>
                  <div className={payTiming === "PARTIAL" ? "sm:col-span-2" : "sm:col-span-1"}>
                    <label className={labelClass}>Notes (Optional)</label>
                    <input
                      type="text"
                      value={quickPayNotes}
                      onChange={(e) => setQuickPayNotes(e.target.value)}
                      placeholder="Optional note on receipt"
                      className={inputClass}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#EAF2FD] px-5 py-3.5 font-mono text-base font-bold text-[#0A2540]">
            <span>Total Charge:</span>
            <span>{fmtEtb(netCharge)}</span>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setRecordModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingRecord}>
              <Printer className="h-4 w-4" />
              {payTiming === "UNPAID" ? "Save Pending Balance" : "Record Payment & Print Receipt"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Collect Balance / Refund Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={
          isRefund
            ? `Issue Refund — ${payTarget?.patient.fullName || ""}`
            : `Collect Payment — ${payTarget?.patient.fullName || ""}`
        }
      >
        <form onSubmit={submitFollowUpPayment} className="space-y-4 text-sm">
          <div className="rounded-xl bg-[#F7F9FC] border border-[#E2E8F0] p-3.5 font-mono text-xs">
            Record: {payTarget?.invoiceNumber} · Remaining Balance:{" "}
            <strong>{fmtEtb(payTarget?.balanceEtb || 0)}</strong>
          </div>
          <div>
            <label className={labelClass}>Amount (ETB) *</label>
            <input
              type="number"
              required
              min={0.01}
              step="0.01"
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Paid By (Payment Method) *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPayMethod(m.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                    payMethod === m.value
                      ? "border-[#0B63CE] bg-[#0B63CE] text-white"
                      : "border-[#CBD5E1] bg-white text-[#0A2540]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelClass}>Transaction Reference / Receipt #</label>
            <input
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g., Telebirr / CBE reference"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isRefund ? "danger" : "primary"}
              loading={processingPay}
            >
              {isRefund ? "Confirm Refund" : "Record & Open Receipt"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Printable Official Clinic Receipt Modal */}
      <Modal
        open={Boolean(receiptView)}
        onClose={() => setReceiptView(null)}
        title="Official Clinic Receipt"
        maxWidth="max-w-md"
      >
        {receiptView && (
          <div className="space-y-4 text-sm">
            <div className="text-center border-b border-[#E2E8F0] pb-4">
              <p className="text-lg font-bold text-[#0A2540]">
                {clinicSettings?.clinicName || "FENAN DENTAL CLINIC"}
              </p>
              <p className="text-xs text-[#475569]">{clinicSettings?.address}</p>
              <p className="font-mono text-xs text-[#475569]">Tel: {clinicSettings?.phone}</p>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[#475569]">Receipt No:</span>
                <span className="font-mono font-bold text-[#0B63CE]">
                  {receiptView.payment.receiptNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Date:</span>
                <span className="font-mono text-xs">
                  {new Date(receiptView.payment.paidAt).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Patient:</span>
                <span className="font-semibold">
                  {receiptView.invoice.patient.fullName} ({receiptView.invoice.patient.patientCode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Paid By:</span>
                <Badge tone="navy">{receiptView.payment.method.replace(/_/g, " ")}</Badge>
              </div>
              {receiptView.payment.referenceNumber && (
                <div className="flex justify-between">
                  <span className="text-[#475569]">Reference #:</span>
                  <span className="font-mono">{receiptView.payment.referenceNumber}</span>
                </div>
              )}
              <div className="border-t border-[#F1F5F9] pt-2 text-xs space-y-1">
                <p className="font-semibold text-[#475569]">Services / Items:</p>
                {receiptView.invoice.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.description} × {it.quantity}
                    </span>
                    <span className="font-mono">{fmtEtb(it.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-base font-bold text-[#0A2540]">
                <span>
                  Amount{" "}
                  {receiptView.payment.isReversal
                    ? "Reversed"
                    : receiptView.payment.isRefund
                    ? "Refunded"
                    : "Paid"}
                  :
                </span>
                <span className="font-mono">{fmtEtb(receiptView.payment.amountEtb)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#475569]">
                <span>Remaining Balance:</span>
                <span className="font-mono font-semibold">
                  {fmtEtb(receiptView.invoice.balanceEtb)}
                </span>
              </div>
            </div>
            <div className="no-print grid grid-cols-2 gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => triggerReceiptDownload(receiptView.invoice, receiptView.payment)}
              >
                <Download className="h-4 w-4" /> Download PDF
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Record Expense Modal */}
      <Modal
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title="Record Clinic Expense"
      >
        <form onSubmit={submitExpense} className="space-y-3 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Category *</label>
              <select
                required
                value={expCategoryId}
                onChange={(e) => setExpCategoryId(e.target.value)}
                className={inputClass}
              >
                {expCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Amount (ETB) *</label>
              <input
                type="number"
                required
                min={0.01}
                step="0.01"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Payment Method</label>
              <select
                value={expMethod}
                onChange={(e) => setExpMethod(e.target.value)}
                className={inputClass}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Expense Date</label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Description *</label>
            <input
              type="text"
              required
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder="e.g., Composite resin restock or clinic electricity bill"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Supplier / Recipient</label>
              <input
                type="text"
                value={expSupplier}
                onChange={(e) => setExpSupplier(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Reference / Receipt #</label>
              <input
                type="text"
                value={expRef}
                onChange={(e) => setExpRef(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Attach Receipt Image / PDF (Optional)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setExpFile(e.target.files?.[0] || null)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setExpModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingExp}>
              Save Expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
