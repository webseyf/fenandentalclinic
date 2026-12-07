"use client";

import React, { useEffect, useState } from "react";
import { Plus, Printer, Wallet, X } from "lucide-react";

interface PaymentRow {
  id: string;
  receiptNumber: string;
  amountEtb: number;
  method: string;
  referenceNumber: string | null;
  isRefund: boolean;
  paidAt: string;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  subtotalEtb: number;
  discountEtb: number;
  discountReason: string | null;
  totalEtb: number;
  paidEtb: number;
  balanceEtb: number;
  status: string;
  issuedAt: string;
  patient: { patientCode: string; fullName: string; phone: string };
  items: { id: string; description: string; quantity: number; lineTotal: number }[];
  payments: PaymentRow[];
}

interface PatientOpt {
  id: string;
  patientCode: string;
  fullName: string;
}

interface ServiceOpt {
  id: string;
  nameEn: string;
  defaultPriceEtb: number;
}

export default function BillingPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [patients, setPatients] = useState<PatientOpt[]>([]);
  const [services, setServices] = useState<ServiceOpt[]>([]);
  const [dailyClosing, setDailyClosing] = useState<Record<string, number>>({});

  const [showNew, setShowNew] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [serviceDesc, setServiceDesc] = useState("Teeth Cleaning");
  const [unitPrice, setUnitPrice] = useState(2200);
  const [discountEtb, setDiscountEtb] = useState(0);
  const [discountReason, setDiscountReason] = useState("");

  const [payInvoiceId, setPayInvoiceId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("CASH");
  const [payRef, setPayRef] = useState("");
  const [isRefund, setIsRefund] = useState(false);

  const [receiptView, setReceiptView] = useState<{
    invoice: InvoiceRow;
    payment: PaymentRow;
  } | null>(null);

  async function loadBilling() {
    const res = await fetch("/api/app/billing");
    if (res.ok) {
      const data = await res.json();
      setInvoices(data.invoices || []);
      setPatients(data.patients || []);
      setServices(data.services || []);
      setDailyClosing(data.dailyClosing || {});
    }
  }

  useEffect(() => {
    loadBilling();
  }, []);

  async function createInvoice(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/app/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId,
        items: [{ description: serviceDesc, quantity: 1, unitPrice }],
        discountEtb,
        discountReason,
      }),
    });
    if (res.ok) {
      setShowNew(false);
      setDiscountEtb(0);
      setDiscountReason("");
      loadBilling();
    }
  }

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payInvoiceId) return;
    const res = await fetch("/api/app/billing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: payInvoiceId,
        amountEtb: payAmount,
        method: payMethod,
        referenceNumber: payRef,
        isRefund,
      }),
    });
    if (res.ok) {
      setPayInvoiceId(null);
      setPayRef("");
      setIsRefund(false);
      loadBilling();
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-[#0A2540]">
            Billing & Finance (ETB)
          </h1>
          <p className="text-xs text-[#475569]">
            Itemized invoices, partial/full payments, printable ETB receipts, refunds, and daily cash closing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" /> New Invoice
        </button>
      </div>

      {/* Printable Receipt Modal */}
      {receiptView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="no-print flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B63CE]">
                Official Clinic Receipt
              </span>
              <button type="button" onClick={() => setReceiptView(null)}>
                <X className="h-4 w-4 text-[#475569]" />
              </button>
            </div>
            <div className="text-center border-b border-[#E2E8F0] pb-4">
              <p className="text-lg font-bold text-[#0A2540]">FENAN DENTAL CLINIC</p>
              <p className="text-xs text-[#475569]">ፌናን የጥርስ ክሊኒክ · Goro Adebabay, Addis Ababa</p>
              <p className="font-mono text-xs text-[#475569]">Tel: +251 912 819 999</p>
            </div>
            <div className="space-y-1.5 text-xs">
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
                <span>Amount {receiptView.payment.isRefund ? "Refunded" : "Paid"}:</span>
                <span className="font-mono">
                  ETB {receiptView.payment.amountEtb.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#475569]">
                <span>Remaining Balance:</span>
                <span className="font-mono">
                  ETB {receiptView.invoice.balanceEtb.toLocaleString()}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0B63CE] px-5 py-2.5 text-xs font-semibold text-white"
            >
              <Printer className="h-3.5 w-3.5" /> Print Receipt
            </button>
          </div>
        </div>
      )}

      {/* Daily Cash Closing Summary */}
      <div className="no-print rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B63CE]">
          <Wallet className="h-4 w-4" /> Today&apos;s Cash Closing Summary
        </div>
        <div className="mt-3 flex flex-wrap gap-6 text-xs">
          {Object.keys(dailyClosing).length === 0 ? (
            <span className="text-[#475569]">No payments recorded today.</span>
          ) : (
            Object.entries(dailyClosing).map(([method, amt]) => (
              <div key={method}>
                <p className="text-[#475569]">{method.replace(/_/g, " ")}</p>
                <p className="font-mono text-base font-bold text-[#0A2540]">
                  ETB {amt.toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {showNew && (
        <form
          onSubmit={createInvoice}
          className="no-print rounded-2xl border border-[#CBD5E1] bg-white p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0A2540]">Create Invoice</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
            <select
              required
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            >
              <option value="">Select Patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.patientCode} — {p.fullName}
                </option>
              ))}
            </select>
            <select
              value={serviceDesc}
              onChange={(e) => {
                setServiceDesc(e.target.value);
                const found = services.find((s) => s.nameEn === e.target.value);
                if (found) setUnitPrice(found.defaultPriceEtb);
              }}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            >
              {services.map((s) => (
                <option key={s.id} value={s.nameEn}>
                  {s.nameEn}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              value={unitPrice}
              onChange={(e) => setUnitPrice(Number(e.target.value))}
              placeholder="Price (ETB)"
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={discountEtb}
              onChange={(e) => setDiscountEtb(Number(e.target.value))}
              placeholder="Discount (ETB)"
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder="Discount Reason (if any)"
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
          >
            Issue Invoice
          </button>
        </form>
      )}

      {payInvoiceId && (
        <form
          onSubmit={recordPayment}
          className="no-print rounded-2xl border border-[#0B63CE] bg-blue-50/60 p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-[#0A2540]">
            {isRefund ? "Record Authorized Refund" : "Record Payment"}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="number"
              required
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              placeholder="Amount (ETB)"
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
            />
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
            >
              <option value="CASH">Cash</option>
              <option value="TELEBIRR">Telebirr</option>
              <option value="CBE_BIRR">CBE Birr</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="POS_CARD">POS Card</option>
            </select>
            <input
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="Reference / Transaction ID"
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-full bg-[#0B63CE] px-5 py-2 text-xs font-semibold text-white"
            >
              Confirm {isRefund ? "Refund" : "Payment"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPayInvoiceId(null);
                setIsRefund(false);
              }}
              className="rounded-full border border-[#CBD5E1] bg-white px-4 py-2 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="no-print space-y-3">
        {invoices.map((inv) => (
          <div
            key={inv.id}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-xs space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono font-bold text-[#0B63CE]">
                  {inv.invoiceNumber}
                </span>{" "}
                · <span className="font-semibold text-[#0A2540]">{inv.patient.fullName}</span> (
                {inv.patient.patientCode})
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#EAF2FD] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B63CE]">
                  {inv.status}
                </span>
                {inv.balanceEtb > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRefund(false);
                      setPayInvoiceId(inv.id);
                      setPayAmount(inv.balanceEtb);
                    }}
                    className="rounded-lg bg-[#0B63CE] px-3 py-1 text-[11px] font-semibold text-white"
                  >
                    Record Payment
                  </button>
                )}
                {inv.paidEtb > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRefund(true);
                      setPayInvoiceId(inv.id);
                      setPayAmount(inv.paidEtb);
                    }}
                    className="rounded-lg border border-red-200 px-3 py-1 text-[11px] text-red-700"
                  >
                    Refund
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-6 font-mono text-[11px] text-[#475569]">
              <span>Total: ETB {inv.totalEtb.toLocaleString()}</span>
              <span>Paid: ETB {inv.paidEtb.toLocaleString()}</span>
              <span className="font-bold text-[#0A2540]">
                Balance: ETB {inv.balanceEtb.toLocaleString()}
              </span>
            </div>
            {inv.payments.length > 0 && (
              <div className="border-t border-[#F1F5F9] pt-2 flex flex-wrap gap-2">
                {inv.payments.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setReceiptView({ invoice: inv, payment: p })}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1 text-[11px] text-[#0A2540] hover:border-[#0B63CE]"
                  >
                    <Printer className="h-3 w-3 text-[#0B63CE]" />
                    {p.receiptNumber} (ETB {p.amountEtb.toLocaleString()})
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
