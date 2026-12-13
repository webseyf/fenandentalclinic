"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Lock,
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
  inputClass,
  labelClass,
} from "@/components/ui/ClinicUI";
import { downloadInvoicePdf } from "@/lib/pdf-export";

interface PaymentRow {
  id: string;
  receiptNumber: string;
  amountEtb: number;
  method: string;
  referenceNumber: string | null;
  isRefund: boolean;
  isReversal: boolean;
  isReversed: boolean;
  paidAt: string;
  receivedBy?: { fullName: string };
}

interface InvoiceItemRow {
  id: string;
  serviceId?: string | null;
  description: string;
  toothRef?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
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

const fmtEtb = (n: number) =>
  `ETB ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function BillingFinancePage() {
  const [tab, setTab] = useState<"dashboard" | "invoices" | "expenses" | "closing" | "audit">(
    "dashboard"
  );
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [patients, setPatients] = useState<{ id: string; patientCode: string; fullName: string }[]>([]);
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

  const [closingSummary, setClosingSummary] = useState<{
    suggestedOpeningEtb: number;
    cashReceiptsEtb: number;
    cashRefundsEtb: number;
    cashExpensesEtb: number;
  } | null>(null);
  const [closings, setClosings] = useState<ClosingRow[]>([]);

  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [invSearch, setInvSearch] = useState("");
  const [invStatusFilter, setInvStatusFilter] = useState("");

  // Invoice builder modal
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [patientId, setPatientId] = useState("");
  const [invDentistId, setInvDentistId] = useState("");
  const [lineItems, setLineItems] = useState<
    { serviceId: string; description: string; toothRef: string; quantity: number; unitPrice: number }[]
  >([{ serviceId: "", description: "Teeth Cleaning", toothRef: "", quantity: 1, unitPrice: 2200 }]);
  const [discountEtb, setDiscountEtb] = useState(0);
  const [discountReason, setDiscountReason] = useState("");
  const [applyTax, setApplyTax] = useState(false);
  const [invNotes, setInvNotes] = useState("");
  const [savingInv, setSavingInv] = useState(false);

  // Payment / Refund modal
  const [payInvoice, setPayInvoice] = useState<InvoiceRow | null>(null);
  const [isRefund, setIsRefund] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("CASH");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [processingPay, setProcessingPay] = useState(false);

  // Receipt modal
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

  function openNewInvoiceModal() {
    setEditingDraftId(null);
    setPatientId(patients[0]?.id || "");
    setInvDentistId("");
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
    setApplyTax(false);
    setInvNotes("");
    setInvModalOpen(true);
  }

  function openEditDraft(inv: InvoiceRow) {
    setEditingDraftId(inv.id);
    setPatientId(inv.patient.id);
    setInvDentistId(inv.dentistId || "");
    setLineItems(
      inv.items.map((it) => ({
        serviceId: it.serviceId || "",
        description: it.description,
        toothRef: it.toothRef || "",
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      }))
    );
    setDiscountEtb(inv.discountEtb);
    setDiscountReason(inv.discountReason || "");
    setInvNotes("");
    setInvModalOpen(true);
  }

  async function submitInvoice(asDraft: boolean) {
    setSavingInv(true);
    setAlert(null);
    try {
      const res = await fetch("/api/app/billing", {
        method: editingDraftId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingDraftId
            ? {
                action: "edit",
                invoiceId: editingDraftId,
                dentistId: invDentistId || null,
                items: lineItems,
                discountEtb,
                discountReason,
                notes: invNotes,
              }
            : {
                patientId,
                dentistId: invDentistId || undefined,
                items: lineItems,
                discountEtb,
                discountReason,
                applyTax,
                isDraft: asDraft,
                notes: invNotes,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save invoice");
      setInvModalOpen(false);
      setAlert({
        type: "success",
        message: editingDraftId
          ? "Draft invoice updated."
          : asDraft
          ? "Invoice saved as Draft."
          : `Invoice ${data.invoice.invoiceNumber} issued.`,
      });
      loadAll();
    } catch (err) {
      setAlert({
        type: "error",
        message: err instanceof Error ? err.message : "Invoice save failed",
      });
    } finally {
      setSavingInv(false);
    }
  }

  async function finalizeDraft(invoiceId: string) {
    const res = await fetch("/api/app/billing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "finalize", invoiceId }),
    });
    if (res.ok) {
      setAlert({ type: "success", message: "Invoice finalized and ready for payment." });
      loadAll();
    }
  }

  async function voidInvoice(invoiceId: string) {
    const res = await fetch("/api/app/billing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "void",
        invoiceId,
        voidReason: "Voided by authorized billing staff",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAlert({ type: "error", message: data.error || "Cannot void invoice" });
      return;
    }
    setAlert({ type: "success", message: "Invoice voided." });
    loadAll();
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payInvoice) return;
    setProcessingPay(true);
    setAlert(null);
    try {
      const idempotencyKey = `${payInvoice.id}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      const res = await fetch("/api/app/billing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: payInvoice.id,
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
      setPayInvoice(null);
      setPayRef("");
      setPayNotes("");
      setAlert({
        type: "success",
        message: `${isRefund ? "Refund" : "Payment"} ${data.payment.receiptNumber} recorded.`,
      });
      loadAll();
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
      message: `Created offsetting reversal ${data.reversal.receiptNumber}. History preserved.`,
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

  const invSubtotal = lineItems.reduce(
    (s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  const expectedCashClosing = closingSummary
    ? Number(openingBalance || 0) +
      closingSummary.cashReceiptsEtb -
      closingSummary.cashRefundsEtb -
      closingSummary.cashExpensesEtb
    : 0;
  const liveVariance = actualCounted !== "" ? Number(actualCounted) - expectedCashClosing : 0;

  const filteredInvoices = invoices.filter((inv) => {
    if (invStatusFilter && inv.status !== invStatusFilter) return false;
    if (invSearch.trim()) {
      const q = invSearch.toLowerCase();
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.patient.fullName.toLowerCase().includes(q) ||
        inv.patient.patientCode.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Management & Billing (ETB)"
        subtitle="Invoicing, multi-method payments, refunds & reversals, expense tracking, daily cash closing, and financial audit trail."
        actions={
          <>
            <Button variant="secondary" onClick={() => setExpModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Record Expense
            </Button>
            <Button onClick={openNewInvoiceModal}>
              <Plus className="h-3.5 w-3.5" /> New Invoice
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

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: "dashboard", label: "Financial Dashboard" },
          { key: "invoices", label: `Invoices & Payments (${invoices.length})` },
          { key: "expenses", label: `Expenses (${expenses.length})` },
          { key: "closing", label: "Daily Cash Closing" },
          { key: "audit", label: "Financial Audit Log" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              tab === t.key
                ? "bg-[#0B63CE] text-white"
                : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0A2540]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. FINANCIAL DASHBOARD */}
      {tab === "dashboard" && summary && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs text-[#475569]">Total Invoiced (Billed)</p>
              <p className="mt-1.5 text-xl font-bold text-[#0A2540]">
                {fmtEtb(summary.totalInvoicedEtb)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">Excludes drafts & voided</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs text-[#475569]">Net Payments Received</p>
              <p className="mt-1.5 text-xl font-bold text-emerald-700">
                {fmtEtb(summary.totalPaymentsReceivedEtb)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Refunds/reversals: {fmtEtb(summary.totalRefundsEtb)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs text-[#475569]">Outstanding Balances</p>
              <p className="mt-1.5 text-xl font-bold text-amber-700">
                {fmtEtb(summary.totalOutstandingEtb)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">Receivable from patients</p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs text-[#475569]">Approved Expenses</p>
              <p className="mt-1.5 text-xl font-bold text-[#D9232E]">
                {fmtEtb(summary.totalExpensesEtb)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">Clinic operating outlays</p>
            </div>
            <div className="rounded-2xl border border-[#0A2540] bg-[#0A2540] p-5 text-white">
              <p className="text-xs text-blue-200">Net Operating Cash</p>
              <p className="mt-1.5 text-xl font-bold">
                {fmtEtb(summary.netOperatingIncomeEtb)}
              </p>
              <p className="mt-1 text-[11px] text-slate-300">Collected minus expenses</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs">
              <span className="text-[#475569]">Today&apos;s Collected Cash/Digital</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#0A2540]">
                {fmtEtb(summary.dailyCollectedEtb)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs">
              <span className="text-[#475569]">This Month Collected</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#0A2540]">
                {fmtEtb(summary.monthlyCollectedEtb)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-xs">
              <span className="text-[#475569]">Year-to-Date Collected</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#0A2540]">
                {fmtEtb(summary.yearlyCollectedEtb)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 text-xs">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#0A2540]">
                <Wallet className="h-4 w-4 text-[#0B63CE]" /> Payment Method Breakdown
              </div>
              {summary.paymentMethodBreakdown.map((m) => (
                <div key={m.name} className="flex justify-between border-b border-[#F1F5F9] py-1.5">
                  <span>{m.name.replace(/_/g, " ")}</span>
                  <span className="font-mono font-semibold">{fmtEtb(m.amountEtb)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#0A2540]">
                <TrendingUp className="h-4 w-4 text-[#0B63CE]" /> Billed Revenue by Dentist
              </div>
              {summary.revenueByDentist.map((d) => (
                <div key={d.name} className="flex justify-between border-b border-[#F1F5F9] py-1.5">
                  <span>{d.name}</span>
                  <span className="font-mono font-semibold">{fmtEtb(d.amountEtb)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#0A2540]">
                <FileText className="h-4 w-4 text-[#0B63CE]" /> Top Billed Services
              </div>
              {summary.revenueByService.map((s) => (
                <div key={s.name} className="flex justify-between border-b border-[#F1F5F9] py-1.5">
                  <span className="truncate pr-2">{s.name}</span>
                  <span className="font-mono font-semibold shrink-0">{fmtEtb(s.amountEtb)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. INVOICES & PAYMENTS */}
      {tab === "invoices" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3">
            <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#F7F9FC] px-3 py-2">
              <Search className="h-4 w-4 text-[#475569]" />
              <input
                type="search"
                placeholder="Search invoice #, patient name, or code..."
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
            <select
              value={invStatusFilter}
              onChange={(e) => setInvStatusFilter(e.target.value)}
              className={inputClass}
            >
              <option value="">All Invoice Statuses</option>
              {["DRAFT", "UNPAID", "PARTIAL", "PAID", "REFUNDED", "VOID"].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {filteredInvoices.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-5 w-5" />}
              title="No invoices found"
              description="Create a new itemized invoice for a patient to begin billing."
            />
          ) : (
            <div className="space-y-3">
              {filteredInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-mono font-bold text-[#0B63CE]">
                        {inv.invoiceNumber}
                      </span>{" "}
                      · <span className="font-semibold text-[#0A2540]">{inv.patient.fullName}</span>{" "}
                      ({inv.patient.patientCode})
                      {inv.dentist && (
                        <span className="ml-2 text-[#475569]">· {inv.dentist.fullName}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          inv.status === "PAID"
                            ? "green"
                            : inv.status === "PARTIAL"
                            ? "blue"
                            : inv.status === "DRAFT"
                            ? "amber"
                            : inv.status === "VOID"
                            ? "neutral"
                            : "red"
                        }
                      >
                        {inv.status}
                      </Badge>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          downloadInvoicePdf({
                            clinicName: clinicSettings?.clinicName,
                            clinicPhone: clinicSettings?.phone,
                            clinicAddress: clinicSettings?.address,
                            invoiceNumber: inv.invoiceNumber,
                            status: inv.status,
                            issuedAt: inv.issuedAt,
                            patientName: inv.patient.fullName,
                            patientCode: inv.patient.patientCode,
                            patientPhone: inv.patient.phone,
                            dentistName: inv.dentist?.fullName,
                            items: inv.items,
                            subtotalEtb: inv.subtotalEtb,
                            discountEtb: inv.discountEtb,
                            taxEtb: inv.taxEtb,
                            totalEtb: inv.totalEtb,
                            paidEtb: inv.paidEtb,
                            balanceEtb: inv.balanceEtb,
                            footerText: clinicSettings?.receiptFooterText,
                          })
                        }
                      >
                        <Download className="h-3 w-3" /> PDF
                      </Button>

                      {inv.status === "DRAFT" && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openEditDraft(inv)}
                          >
                            <Edit3 className="h-3 w-3" /> Edit Draft
                          </Button>
                          <Button size="sm" onClick={() => finalizeDraft(inv.id)}>
                            Finalize Invoice
                          </Button>
                        </>
                      )}

                      {inv.status !== "DRAFT" && inv.status !== "VOID" && inv.balanceEtb > 0 && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setPayInvoice(inv);
                            setIsRefund(false);
                            setPayAmount(inv.balanceEtb);
                          }}
                        >
                          Record Payment
                        </Button>
                      )}

                      {inv.status !== "VOID" && inv.paidEtb > 0 && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            setPayInvoice(inv);
                            setIsRefund(true);
                            setPayAmount(inv.paidEtb);
                          }}
                        >
                          Refund
                        </Button>
                      )}

                      {inv.status !== "VOID" && inv.paidEtb === 0 && (
                        <Button size="sm" variant="ghost" onClick={() => voidInvoice(inv.id)}>
                          Void
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-[11px] text-[#475569]">
                    {inv.items.map((it) => (
                      <span key={it.id} className="rounded-lg bg-[#F7F9FC] px-2.5 py-1">
                        {it.description} × {it.quantity} ={" "}
                        <strong className="font-mono">{fmtEtb(it.lineTotal)}</strong>
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-6 font-mono text-[11px] text-[#475569]">
                    <span>Total: {fmtEtb(inv.totalEtb)}</span>
                    <span>Paid: {fmtEtb(inv.paidEtb)}</span>
                    <span className="font-bold text-[#0A2540]">
                      Balance: {fmtEtb(inv.balanceEtb)}
                    </span>
                  </div>

                  {inv.payments.length > 0 && (
                    <div className="border-t border-[#F1F5F9] pt-2.5 flex flex-wrap gap-2">
                      {inv.payments.map((p) => (
                        <div
                          key={p.id}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1 text-[11px]"
                        >
                          <button
                            type="button"
                            onClick={() => setReceiptView({ invoice: inv, payment: p })}
                            className="inline-flex items-center gap-1 font-medium text-[#0A2540] hover:text-[#0B63CE] cursor-pointer"
                          >
                            <Printer className="h-3 w-3 text-[#0B63CE]" />
                            {p.receiptNumber} ({p.isReversal ? "REV" : p.isRefund ? "REF" : "PAY"}{" "}
                            {fmtEtb(p.amountEtb)} · {p.method})
                          </button>
                          {!p.isReversal && !p.isReversed && (
                            <button
                              type="button"
                              onClick={() => reversePayment(p.id)}
                              title="Reverse this transaction (creates offsetting entry)"
                              className="ml-1 rounded px-1.5 py-0.5 text-[10px] text-[#D9232E] hover:bg-red-50 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3 inline" /> Reverse
                            </button>
                          )}
                          {p.isReversed && (
                            <span className="text-[10px] text-slate-400">(Reversed)</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. EXPENSES */}
      {tab === "expenses" && (
        <div className="space-y-4">
          {expenses.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="No expenses recorded"
              description="Track clinic supplies, lab fees, utilities, payroll, and attach receipts."
              action={<Button onClick={() => setExpModalOpen(true)}>Record First Expense</Button>}
            />
          ) : (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F9FC] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Expense #</th>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Category & Description</th>
                      <th className="px-4 py-3 font-semibold">Supplier</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {expenses.map((ex) => (
                      <tr key={ex.id} className="hover:bg-[#F7F9FC]">
                        <td className="px-4 py-3 font-mono font-bold text-[#0A2540]">
                          {ex.expenseNumber}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          {new Date(ex.expenseDate).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="blue">{ex.category.name}</Badge>
                          <p className="mt-1 text-[#0A2540]">{ex.description}</p>
                        </td>
                        <td className="px-4 py-3 text-[#475569]">
                          {ex.supplierOrRecipient || "—"}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#D9232E]">
                          {fmtEtb(ex.amountEtb)}
                          <p className="text-[10px] font-normal text-[#64748B]">{ex.method}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              ex.status === "APPROVED"
                                ? "green"
                                : ex.status === "REJECTED"
                                ? "red"
                                : "amber"
                            }
                          >
                            {ex.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5">
                          {ex.attachmentKey && (
                            <a
                              href={`/api/app/expenses/${ex.id}/file`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-semibold text-[#0B63CE]"
                            >
                              Receipt
                            </a>
                          )}
                          {ex.status === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => updateExpenseStatus(ex.id, "APPROVED")}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => updateExpenseStatus(ex.id, "REJECTED")}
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 text-xs">
          <form
            onSubmit={submitCashClosing}
            className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
              <Lock className="h-4 w-4 text-[#0B63CE]" />
              <h2 className="text-base font-bold text-[#0A2540]">Perform Daily Cash Closing</h2>
            </div>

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

            <div>
              <label className={labelClass}>Opening Cash Drawer Balance (ETB)</label>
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

            {closingSummary && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 space-y-1.5">
                <div className="flex justify-between">
                  <span>Recorded Cash Receipts (+):</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {fmtEtb(closingSummary.cashReceiptsEtb)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Recorded Cash Refunds (-):</span>
                  <span className="font-mono font-semibold text-[#D9232E]">
                    {fmtEtb(closingSummary.cashRefundsEtb)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Approved Cash Expenses (-):</span>
                  <span className="font-mono font-semibold text-[#D9232E]">
                    {fmtEtb(closingSummary.cashExpensesEtb)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2 font-bold text-[#0A2540]">
                  <span>Expected Closing Balance:</span>
                  <span className="font-mono">{fmtEtb(expectedCashClosing)}</span>
                </div>
              </div>
            )}

            <div>
              <label className={labelClass}>Actual Counted Cash (ETB) *</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={actualCounted}
                onChange={(e) => setActualCounted(e.target.value)}
                placeholder="Enter physical cash counted"
                className={inputClass}
              />
              {actualCounted !== "" && (
                <p
                  className={`mt-1 font-mono font-semibold ${
                    liveVariance === 0
                      ? "text-emerald-700"
                      : liveVariance > 0
                      ? "text-[#0B63CE]"
                      : "text-[#D9232E]"
                  }`}
                >
                  Difference / Variance: {fmtEtb(liveVariance)}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Closing Notes</label>
              <textarea
                rows={2}
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                placeholder="Explain any overage/shortage or bank deposit notes"
                className={inputClass}
              />
            </div>

            <Button type="submit" loading={savingClosing} className="w-full">
              <CheckCircle2 className="h-3.5 w-3.5" /> Submit Cash Closing Record
            </Button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3">
            <h2 className="text-base font-bold text-[#0A2540]">Historical Cash Closings</h2>
            {closings.length === 0 ? (
              <p className="py-8 text-center text-[#475569]">No cash closings recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9]">
                {closings.map((c) => (
                  <div key={c.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#0B63CE]">
                        {c.closingNumber} · {c.closingDate}
                      </span>
                      <Badge tone={c.varianceEtb === 0 ? "green" : "amber"}>
                        Variance: {fmtEtb(c.varianceEtb)}
                      </Badge>
                    </div>
                    <p className="text-[#475569]">
                      Opening: {fmtEtb(c.openingBalanceEtb)} · Expected:{" "}
                      {fmtEtb(c.expectedClosingEtb)} · Counted:{" "}
                      <strong>{fmtEtb(c.actualCountedEtb)}</strong>
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Closed by {c.closedBy.fullName} on {new Date(c.closedAt).toLocaleString()}
                      {c.notes ? ` · ${c.notes}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. FINANCIAL AUDIT LOG */}
      {tab === "audit" && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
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
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#475569]">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold text-[#0A2540]">{l.actorName}</span>
                      <span className="ml-1 text-[10px] text-[#64748B]">({l.actorRole})</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone="blue">{l.action}</Badge>
                    </td>
                    <td className="px-4 py-2.5 font-mono">{l.referenceNumber || l.entityId}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold">
                      {l.amountEtb !== null ? fmtEtb(l.amountEtb) : "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-[#475569] max-w-xs truncate">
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

      {/* Multi-Line Invoice Builder Modal */}
      <Modal
        open={invModalOpen}
        onClose={() => setInvModalOpen(false)}
        title={editingDraftId ? "Edit Draft Invoice" : "Create Itemized Invoice (ETB)"}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Patient *</label>
              <select
                required
                disabled={Boolean(editingDraftId)}
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className={inputClass}
              >
                <option value="">Select Patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.patientCode} — {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Treating Dentist (for revenue attribution)</label>
              <select
                value={invDentistId}
                onChange={(e) => setInvDentistId(e.target.value)}
                className={inputClass}
              >
                <option value="">Unassigned / General</option>
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0A2540]">Line Items</span>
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
                <Plus className="h-3 w-3" /> Add Line Item
              </Button>
            </div>

            {lineItems.map((it, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3 sm:grid-cols-12 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[10px] font-semibold text-[#475569] mb-1">
                    Catalogue Service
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
                    <option value="">Custom Item...</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameEn} ({fmtEtb(s.defaultPriceEtb)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[10px] font-semibold text-[#475569] mb-1">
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
                  <label className="block text-[10px] font-semibold text-[#475569] mb-1">
                    Tooth
                  </label>
                  <input
                    type="text"
                    value={it.toothRef}
                    placeholder="36"
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, toothRef: e.target.value } : r))
                      )
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[10px] font-semibold text-[#475569] mb-1">
                    Qty
                  </label>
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
                  <label className="block text-[10px] font-semibold text-[#475569] mb-1">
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
                      onClick={() =>
                        setLineItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#D9232E]" />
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
              <label className={labelClass}>Discount Reason</label>
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {!editingDraftId && clinicSettings && clinicSettings.taxRatePercent > 0 && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={applyTax}
                onChange={(e) => setApplyTax(e.target.checked)}
              />
              <span>
                Apply clinic tax ({clinicSettings.taxLabel || "Tax"}{" "}
                {clinicSettings.taxRatePercent}%)
              </span>
            </label>
          )}

          <div className="flex items-center justify-between rounded-xl bg-[#EAF2FD] px-4 py-3 font-mono font-bold text-[#0A2540]">
            <span>Estimated Invoice Total:</span>
            <span>{fmtEtb(Math.max(0, invSubtotal - discountEtb))}</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setInvModalOpen(false)}>
              Cancel
            </Button>
            {!editingDraftId && (
              <Button
                type="button"
                variant="secondary"
                loading={savingInv}
                onClick={() => submitInvoice(true)}
              >
                Save as Draft
              </Button>
            )}
            <Button type="button" loading={savingInv} onClick={() => submitInvoice(false)}>
              {editingDraftId ? "Save Draft Changes" : "Issue Invoice"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Record Payment / Refund Modal */}
      <Modal
        open={Boolean(payInvoice)}
        onClose={() => setPayInvoice(null)}
        title={
          isRefund
            ? `Issue Refund — ${payInvoice?.invoiceNumber || ""}`
            : `Record Payment — ${payInvoice?.invoiceNumber || ""}`
        }
      >
        <form onSubmit={submitPayment} className="space-y-4 text-xs">
          <div className="rounded-xl bg-[#F7F9FC] p-3 font-mono">
            Patient: {payInvoice?.patient.fullName} · Remaining Balance:{" "}
            <strong>{fmtEtb(payInvoice?.balanceEtb || 0)}</strong>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              <label className={labelClass}>Payment Method *</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className={inputClass}
              >
                <option value="CASH">Cash</option>
                <option value="TELEBIRR">Telebirr</option>
                <option value="CBE_BIRR">CBE Birr</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="POS_CARD">POS Card</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Transaction Reference / Receipt #</label>
            <input
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g., FT26340..."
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
            <Button type="button" variant="secondary" onClick={() => setPayInvoice(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isRefund ? "danger" : "primary"}
              loading={processingPay}
            >
              Confirm {isRefund ? "Refund" : "Payment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Printable Receipt Modal */}
      <Modal
        open={Boolean(receiptView)}
        onClose={() => setReceiptView(null)}
        title="Official Clinic Receipt"
        maxWidth="max-w-md"
      >
        {receiptView && (
          <div className="space-y-4 text-xs">
            <div className="text-center border-b border-[#E2E8F0] pb-4">
              <p className="text-lg font-bold text-[#0A2540]">
                {clinicSettings?.clinicName || "FENAN DENTAL CLINIC"}
              </p>
              <p className="text-[#475569]">{clinicSettings?.address}</p>
              <p className="font-mono text-[#475569]">Tel: {clinicSettings?.phone}</p>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#475569]">Receipt No:</span>
                <span className="font-mono font-bold">{receiptView.payment.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Invoice No:</span>
                <span className="font-mono">{receiptView.invoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Patient:</span>
                <span className="font-semibold">{receiptView.invoice.patient.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Method:</span>
                <span>{receiptView.payment.method.replace(/_/g, " ")}</span>
              </div>
              {receiptView.payment.referenceNumber && (
                <div className="flex justify-between">
                  <span className="text-[#475569]">Reference:</span>
                  <span className="font-mono">{receiptView.payment.referenceNumber}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-bold text-[#0A2540]">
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
              <div className="flex justify-between text-[#475569]">
                <span>Remaining Balance:</span>
                <span className="font-mono">{fmtEtb(receiptView.invoice.balanceEtb)}</span>
              </div>
            </div>
            <Button type="button" onClick={() => window.print()} className="no-print w-full">
              <Printer className="h-3.5 w-3.5" /> Print Receipt
            </Button>
          </div>
        )}
      </Modal>

      {/* Record Expense Modal */}
      <Modal
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title="Record Clinic Expense"
      >
        <form onSubmit={submitExpense} className="space-y-3 text-xs">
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
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="TELEBIRR">Telebirr</option>
                <option value="CBE_BIRR">CBE Birr</option>
                <option value="POS_CARD">POS Card</option>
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
