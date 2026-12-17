import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { PaymentMethod, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  recordFinancialAudit,
  requirePermission,
} from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

function serializeInvoice<
  T extends {
    subtotalEtb: Prisma.Decimal;
    discountEtb: Prisma.Decimal;
    taxEtb: Prisma.Decimal;
    totalEtb: Prisma.Decimal;
    paidEtb: Prisma.Decimal;
    balanceEtb: Prisma.Decimal;
    items?: { unitPrice: Prisma.Decimal; lineTotal: Prisma.Decimal }[];
    payments?: { amountEtb: Prisma.Decimal }[];
  },
>(inv: T) {
  return {
    ...inv,
    subtotalEtb: toEtbNumber(inv.subtotalEtb),
    discountEtb: toEtbNumber(inv.discountEtb),
    taxEtb: toEtbNumber(inv.taxEtb),
    totalEtb: toEtbNumber(inv.totalEtb),
    paidEtb: toEtbNumber(inv.paidEtb),
    balanceEtb: toEtbNumber(inv.balanceEtb),
    ...(inv.items
      ? {
          items: inv.items.map((it) => ({
            ...it,
            unitPrice: toEtbNumber(it.unitPrice),
            lineTotal: toEtbNumber(it.lineTotal),
          })),
        }
      : {}),
    ...(inv.payments
      ? {
          payments: inv.payments.map((p) => ({
            ...p,
            amountEtb: toEtbNumber(p.amountEtb),
          })),
        }
      : {}),
  };
}

export async function GET() {
  try {
    await requirePermission("billing:view");
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      invoices,
      patients,
      services,
      dentists,
      allPayments,
      approvedExpenses,
      clinicSetting,
      financialLogs,
    ] = await Promise.all([
      prisma.invoice.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
          dentist: { select: { id: true, fullName: true } },
          items: true,
          payments: {
            include: { receivedBy: { select: { fullName: true } } },
            orderBy: { paidAt: "desc" },
          },
        },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true, phone: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.serviceCatalog.findMany({
        where: { isActive: true, isArchived: false },
        orderBy: { nameEn: "asc" },
      }),
      prisma.user.findMany({
        where: { isActive: true, OR: [{ isDentist: true }, { role: "DENTIST" }] },
        select: { id: true, fullName: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.payment.findMany({
        include: {
          invoice: {
            select: {
              dentistId: true,
              dentist: { select: { fullName: true } },
              items: { select: { description: true, lineTotal: true } },
            },
          },
        },
        orderBy: { paidAt: "desc" },
      }),
      prisma.expense.findMany({
        where: { status: "APPROVED" },
        select: { amountEtb: true, expenseDate: true, method: true },
      }),
      prisma.clinicSetting.findUnique({ where: { id: "default" } }),
      prisma.financialAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);

    let totalInvoicedDec = ZERO_ETB;
    let totalOutstandingDec = ZERO_ETB;
    const revenueByDentistDec: Record<string, Prisma.Decimal> = {};
    const revenueByServiceDec: Record<string, Prisma.Decimal> = {};

    for (const inv of invoices) {
      if (inv.status !== "VOID" && inv.status !== "DRAFT") {
        totalInvoicedDec = totalInvoicedDec.plus(inv.totalEtb);
        totalOutstandingDec = totalOutstandingDec.plus(inv.balanceEtb);
        const docName = inv.dentist?.fullName || "Unassigned Clinician";
        revenueByDentistDec[docName] = (revenueByDentistDec[docName] ?? ZERO_ETB).plus(
          inv.totalEtb
        );
        for (const it of inv.items) {
          revenueByServiceDec[it.description] = (
            revenueByServiceDec[it.description] ?? ZERO_ETB
          ).plus(it.lineTotal);
        }
      }
    }

    let totalCollectedDec = ZERO_ETB;
    let totalRefundsDec = ZERO_ETB;
    let dailyCollectedDec = ZERO_ETB;
    let monthlyCollectedDec = ZERO_ETB;
    let yearlyCollectedDec = ZERO_ETB;
    const methodBreakdownDec: Record<string, Prisma.Decimal> = {};
    const dailyClosingDec: Record<string, Prisma.Decimal> = {};

    for (const p of allPayments) {
      const signed = p.isRefund || p.isReversal ? p.amountEtb.negated() : p.amountEtb;
      if (p.isRefund || p.isReversal) {
        totalRefundsDec = totalRefundsDec.plus(p.amountEtb);
      } else {
        totalCollectedDec = totalCollectedDec.plus(p.amountEtb);
      }
      methodBreakdownDec[p.method] = (methodBreakdownDec[p.method] ?? ZERO_ETB).plus(signed);
      if (p.paidAt >= startOfDay) {
        dailyCollectedDec = dailyCollectedDec.plus(signed);
        dailyClosingDec[p.method] = (dailyClosingDec[p.method] ?? ZERO_ETB).plus(signed);
      }
      if (p.paidAt >= startOfMonth) {
        monthlyCollectedDec = monthlyCollectedDec.plus(signed);
      }
      if (p.paidAt >= startOfYear) {
        yearlyCollectedDec = yearlyCollectedDec.plus(signed);
      }
    }

    const netCollectedDec = totalCollectedDec.minus(totalRefundsDec);
    const totalExpensesDec = approvedExpenses.reduce(
      (sum, e) => sum.plus(e.amountEtb),
      ZERO_ETB
    );
    const netOperatingIncomeDec = netCollectedDec.minus(totalExpensesDec);

    const mapDec = (rec: Record<string, Prisma.Decimal>) =>
      Object.entries(rec)
        .map(([name, val]) => ({ name, amountEtb: toEtbNumber(val) }))
        .sort((a, b) => b.amountEtb - a.amountEtb);

    return NextResponse.json({
      invoices: invoices.map(serializeInvoice),
      patients,
      services: services.map((s) => ({
        ...s,
        defaultPriceEtb: toEtbNumber(s.defaultPriceEtb),
      })),
      dentists,
      dailyClosing: Object.fromEntries(
        Object.entries(dailyClosingDec).map(([k, v]) => [k, toEtbNumber(v)])
      ),
      summary: {
        totalInvoicedEtb: toEtbNumber(totalInvoicedDec),
        totalPaymentsReceivedEtb: toEtbNumber(netCollectedDec),
        grossPaymentsEtb: toEtbNumber(totalCollectedDec),
        totalRefundsEtb: toEtbNumber(totalRefundsDec),
        totalOutstandingEtb: toEtbNumber(totalOutstandingDec),
        totalExpensesEtb: toEtbNumber(totalExpensesDec),
        netOperatingIncomeEtb: toEtbNumber(netOperatingIncomeDec),
        dailyCollectedEtb: toEtbNumber(dailyCollectedDec),
        monthlyCollectedEtb: toEtbNumber(monthlyCollectedDec),
        yearlyCollectedEtb: toEtbNumber(yearlyCollectedDec),
        paymentMethodBreakdown: mapDec(methodBreakdownDec),
        revenueByDentist: mapDec(revenueByDentistDec),
        revenueByService: mapDec(revenueByServiceDec).slice(0, 10),
      },
      clinicSettings: clinicSetting
        ? {
            clinicName: clinicSetting.clinicName,
            phone: clinicSetting.phone,
            address: clinicSetting.address,
            taxRatePercent: toEtbNumber(clinicSetting.taxRatePercent),
            taxLabel: clinicSetting.taxLabel,
            receiptFooterText: clinicSetting.receiptFooterText,
          }
        : null,
      financialLogs: financialLogs.map((l) => ({
        ...l,
        amountEtb: l.amountEtb !== null ? toEtbNumber(l.amountEtb) : null,
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("Billing GET error:", err);
    return NextResponse.json({ error: "Failed to load billing" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("billing:write");
    const body = await req.json();
    const {
      patientId,
      dentistId,
      items,
      discountEtb,
      discountReason,
      applyTax,
      isDraft,
      notes,
      immediatePayment,
    } = body as {
      patientId: string;
      dentistId?: string;
      items: {
        serviceId?: string;
        description: string;
        toothRef?: string;
        quantity: number;
        unitPrice: number | string;
      }[];
      discountEtb?: number | string;
      discountReason?: string;
      applyTax?: boolean;
      isDraft?: boolean;
      notes?: string;
      immediatePayment?: {
        amountEtb?: number | string;
        method?: PaymentMethod;
        referenceNumber?: string;
        notes?: string;
        idempotencyKey?: string;
      } | null;
    };

    if (!patientId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Patient and at least one invoice line item are required." },
        { status: 400 }
      );
    }

    const parsedItems: {
      serviceId: string | null;
      description: string;
      toothRef: string | null;
      quantity: number;
      unitPrice: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
    }[] = [];

    let subtotal = ZERO_ETB;
    for (const it of items) {
      const qty = Math.trunc(Number(it.quantity));
      if (!it.description?.trim() || !Number.isInteger(qty) || qty <= 0) {
        return NextResponse.json(
          { error: "Each line item must have a description and positive integer quantity." },
          { status: 400 }
        );
      }
      const unitPrice = toDecimal(it.unitPrice);
      if (unitPrice.lt(ZERO_ETB)) {
        return NextResponse.json(
          { error: "Line item price cannot be negative." },
          { status: 400 }
        );
      }
      const lineTotal = unitPrice.mul(qty).toDecimalPlaces(2);
      subtotal = subtotal.plus(lineTotal);
      parsedItems.push({
        serviceId: it.serviceId || null,
        description: it.description.trim(),
        toothRef: it.toothRef?.trim() || null,
        quantity: qty,
        unitPrice,
        lineTotal,
      });
    }

    const discount =
      discountEtb !== undefined && discountEtb !== "" ? toDecimal(discountEtb) : ZERO_ETB;
    if (discount.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Discount cannot be negative." }, { status: 400 });
    }
    if (discount.gt(ZERO_ETB)) {
      await requirePermission("billing:discount");
    }
    if (discount.gt(subtotal)) {
      return NextResponse.json(
        { error: "Discount cannot exceed invoice subtotal." },
        { status: 400 }
      );
    }

    const clinicSetting = await prisma.clinicSetting.findUnique({ where: { id: "default" } });
    if (
      discount.gt(ZERO_ETB) &&
      clinicSetting &&
      !["SUPER_ADMIN", "CLINIC_MANAGER", "ACCOUNTANT"].includes(user.role)
    ) {
      const maxPct = clinicSetting.maxStaffDiscountPercent;
      const pct = subtotal.gt(ZERO_ETB)
        ? discount.div(subtotal).mul(100)
        : ZERO_ETB;
      if (pct.gt(maxPct)) {
        return NextResponse.json(
          {
            error: `Discount exceeds staff limit of ${maxPct.toFixed(0)}%. Manager or Accountant approval required.`,
          },
          { status: 403 }
        );
      }
    }

    const taxableAmount = subtotal.minus(discount);
    const taxRate = applyTax && clinicSetting ? clinicSetting.taxRatePercent : ZERO_ETB;
    const taxEtb = taxableAmount.mul(taxRate).div(100).toDecimalPlaces(2);
    const total = taxableAmount.plus(taxEtb).toDecimalPlaces(2);

    const prefix = clinicSetting?.invoicePrefix || "INV";
    const receiptPrefix = clinicSetting?.receiptPrefix || "RCP";
    const invoiceNumber = `${prefix}-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    let payAmountDec = ZERO_ETB;
    let payMethod: PaymentMethod = "CASH";
    const hasImmediatePayment = Boolean(immediatePayment && !isDraft);
    if (hasImmediatePayment && immediatePayment) {
      const allowedMethods: PaymentMethod[] = [
        "CASH",
        "TELEBIRR",
        "CBE_BIRR",
        "BANK_TRANSFER",
        "POS_CARD",
      ];
      payMethod =
        immediatePayment.method && allowedMethods.includes(immediatePayment.method)
          ? immediatePayment.method
          : "CASH";
      payAmountDec =
        immediatePayment.amountEtb !== undefined &&
        immediatePayment.amountEtb !== null &&
        immediatePayment.amountEtb !== ""
          ? toDecimal(immediatePayment.amountEtb)
          : total;
      if (payAmountDec.lte(ZERO_ETB)) {
        return NextResponse.json(
          { error: "Payment amount must be greater than zero." },
          { status: 400 }
        );
      }
      if (payAmountDec.gt(total)) {
        return NextResponse.json(
          { error: "Payment amount cannot exceed total charge." },
          { status: 400 }
        );
      }
    }

    const receiptNumber = `${receiptPrefix}-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const txResult = await prisma.$transaction(async (tx) => {
      if (hasImmediatePayment && immediatePayment?.idempotencyKey) {
        const dup = await tx.payment.findUnique({
          where: { idempotencyKey: immediatePayment.idempotencyKey },
        });
        if (dup) throw new Error("DUPLICATE_PAYMENT");
      }

      const initialPaid = hasImmediatePayment ? payAmountDec : ZERO_ETB;
      const initialBalance = total.minus(initialPaid).toDecimalPlaces(2);
      const initialStatus = isDraft
        ? "DRAFT"
        : initialBalance.lte(ZERO_ETB)
        ? "PAID"
        : initialPaid.gt(ZERO_ETB)
        ? "PARTIAL"
        : "UNPAID";

      const createdInv = await tx.invoice.create({
        data: {
          invoiceNumber,
          patientId,
          dentistId: dentistId || null,
          createdById: user.id,
          subtotalEtb: subtotal,
          discountEtb: discount,
          discountReason: discountReason?.trim() || null,
          taxEtb,
          totalEtb: total,
          paidEtb: initialPaid,
          balanceEtb: initialBalance,
          status: initialStatus,
          finalizedAt: isDraft ? null : new Date(),
          notes: notes?.trim() || null,
          items: { create: parsedItems },
        },
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
          dentist: { select: { id: true, fullName: true } },
          items: true,
        },
      });

      let createdPayment = null;
      if (hasImmediatePayment && immediatePayment) {
        createdPayment = await tx.payment.create({
          data: {
            receiptNumber,
            idempotencyKey: immediatePayment.idempotencyKey || null,
            invoiceId: createdInv.id,
            amountEtb: payAmountDec,
            method: payMethod,
            referenceNumber: immediatePayment.referenceNumber?.trim() || null,
            receivedById: user.id,
            notes: immediatePayment.notes?.trim() || null,
          },
          include: { receivedBy: { select: { fullName: true } } },
        });
      }

      return { invoice: createdInv, payment: createdPayment };
    });

    const { invoice, payment } = txResult;

    await Promise.all([
      recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: isDraft ? "INVOICE_DRAFT_CREATE" : "INVOICE_CREATE",
        entityType: "Invoice",
        entityId: invoice.id,
        ipAddress: getClientIp(req),
        details: {
          invoiceNumber,
          totalEtb: toEtbNumber(total),
          ...(payment ? { receiptNumber, method: payMethod, paidEtb: toEtbNumber(payAmountDec) } : {}),
        },
      }),
      recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: payment ? "PAYMENT_RECORD" : isDraft ? "INVOICE_DRAFT_CREATE" : "INVOICE_CREATE",
        entityType: payment ? "Payment" : "Invoice",
        entityId: payment ? payment.id : invoice.id,
        referenceNumber: payment ? receiptNumber : invoiceNumber,
        amountEtb: toEtbNumber(payment ? payAmountDec : total),
        newValue: {
          subtotalEtb: toEtbNumber(subtotal),
          discountEtb: toEtbNumber(discount),
          taxEtb: toEtbNumber(taxEtb),
          totalEtb: toEtbNumber(total),
          paidEtb: toEtbNumber(invoice.paidEtb),
          balanceEtb: toEtbNumber(invoice.balanceEtb),
          method: payment ? payMethod : undefined,
          status: invoice.status,
        },
      }),
    ]);

    return NextResponse.json(
      {
        invoice: serializeInvoice({
          ...invoice,
          payments: payment ? [payment] : [],
        }),
        payment: payment ? { ...payment, amountEtb: toEtbNumber(payment.amountEtb) } : null,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid numeric amount." }, { status: 400 });
    if (msg === "DUPLICATE_PAYMENT") return NextResponse.json({ error: "Duplicate payment submission blocked." }, { status: 409 });
    return NextResponse.json({ error: "Failed to record billing" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("billing:write");
    const body = await req.json();

    // 1. Edit draft invoice before finalization
    if (body.action === "edit") {
      await requirePermission("billing:edit");
      const { invoiceId, items, discountEtb, discountReason, dentistId, notes } = body;
      const existing = await prisma.invoice.findUnique({
        where: { id: invoiceId },
        include: { items: true },
      });
      if (!existing) {
        return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
      }
      if (existing.status !== "DRAFT") {
        return NextResponse.json(
          { error: "Only DRAFT invoices can be edited before finalization." },
          { status: 409 }
        );
      }
      if (!Array.isArray(items) || items.length === 0) {
        return NextResponse.json({ error: "At least one line item is required." }, { status: 400 });
      }

      let subtotal = ZERO_ETB;
      const parsedItems: Array<{
        serviceId: string | null;
        description: string;
        toothRef: string | null;
        quantity: number;
        unitPrice: ReturnType<typeof toDecimal>;
        lineTotal: ReturnType<typeof toDecimal>;
      }> = [];
      for (const it of items) {
        const qty = Math.trunc(Number(it.quantity));
        const unitPrice = toDecimal(it.unitPrice);
        if (!it.description?.trim() || qty <= 0 || unitPrice.lt(ZERO_ETB)) {
          return NextResponse.json({ error: "Invalid invoice line item." }, { status: 400 });
        }
        const lineTotal = unitPrice.mul(qty).toDecimalPlaces(2);
        subtotal = subtotal.plus(lineTotal);
        parsedItems.push({
          serviceId: it.serviceId || null,
          description: it.description.trim(),
          toothRef: it.toothRef?.trim() || null,
          quantity: qty,
          unitPrice,
          lineTotal,
        });
      }

      const discount =
        discountEtb !== undefined && discountEtb !== "" ? toDecimal(discountEtb) : ZERO_ETB;
      if (discount.gt(ZERO_ETB)) await requirePermission("billing:discount");
      if (discount.lt(ZERO_ETB) || discount.gt(subtotal)) {
        return NextResponse.json({ error: "Invalid discount amount." }, { status: 400 });
      }
      const total = subtotal.minus(discount).toDecimalPlaces(2);

      const updated = await prisma.$transaction(async (tx) => {
        await tx.invoiceItem.deleteMany({ where: { invoiceId } });
        return tx.invoice.update({
          where: { id: invoiceId },
          data: {
            dentistId: dentistId !== undefined ? dentistId || null : existing.dentistId,
            subtotalEtb: subtotal,
            discountEtb: discount,
            discountReason: discountReason?.trim() || null,
            totalEtb: total,
            balanceEtb: total,
            notes: notes !== undefined ? notes?.trim() || null : existing.notes,
            items: { create: parsedItems },
          },
          include: { items: true },
        });
      });

      await recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "INVOICE_DRAFT_EDIT",
        entityType: "Invoice",
        entityId: updated.id,
        referenceNumber: updated.invoiceNumber,
        amountEtb: toEtbNumber(total),
        previousValue: { totalEtb: toEtbNumber(existing.totalEtb) },
        newValue: { totalEtb: toEtbNumber(total) },
      });

      return NextResponse.json({ invoice: serializeInvoice(updated) });
    }

    // 2. Finalize draft invoice
    if (body.action === "finalize") {
      const existing = await prisma.invoice.findUnique({ where: { id: body.invoiceId } });
      if (!existing) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
      if (existing.status !== "DRAFT") {
        return NextResponse.json({ error: "Invoice is already finalized." }, { status: 409 });
      }
      const nextStatus = existing.balanceEtb.lte(ZERO_ETB) ? "PAID" : "UNPAID";
      const updated = await prisma.invoice.update({
        where: { id: existing.id },
        data: { status: nextStatus, finalizedAt: new Date() },
      });
      await recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "INVOICE_FINALIZE",
        entityType: "Invoice",
        entityId: updated.id,
        referenceNumber: updated.invoiceNumber,
        amountEtb: toEtbNumber(updated.totalEtb),
        previousValue: { status: "DRAFT" },
        newValue: { status: nextStatus },
      });
      return NextResponse.json({ invoice: serializeInvoice(updated) });
    }

    // 3. Void invoice
    if (body.action === "void") {
      await requirePermission("billing:edit");
      const existing = await prisma.invoice.findUnique({ where: { id: body.invoiceId } });
      if (!existing) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
      if (existing.paidEtb.gt(ZERO_ETB)) {
        return NextResponse.json(
          { error: "Cannot void an invoice with recorded payments. Refund or reverse payments first." },
          { status: 409 }
        );
      }
      const updated = await prisma.invoice.update({
        where: { id: existing.id },
        data: {
          status: "VOID",
          balanceEtb: ZERO_ETB,
          voidedAt: new Date(),
          voidReason: body.voidReason?.trim() || "Voided by authorized staff",
        },
      });
      await recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "INVOICE_VOID",
        entityType: "Invoice",
        entityId: updated.id,
        referenceNumber: updated.invoiceNumber,
        previousValue: { status: existing.status },
        newValue: { status: "VOID", voidReason: updated.voidReason },
      });
      return NextResponse.json({ invoice: serializeInvoice(updated) });
    }

    // 4. Reverse a completed payment (never delete history!)
    if (body.action === "reverse" && body.paymentId) {
      await requirePermission("billing:reverse");
      const reversalResult = await prisma.$transaction(async (tx) => {
        const orig = await tx.payment.findUnique({ where: { id: body.paymentId } });
        if (!orig) throw new Error("PAYMENT_NOT_FOUND");
        if (orig.isReversed || orig.isReversal) throw new Error("ALREADY_REVERSED");

        await tx.$queryRaw`SELECT id FROM Invoice WHERE id = ${orig.invoiceId} FOR UPDATE`;
        const invoice = await tx.invoice.findUnique({ where: { id: orig.invoiceId } });
        if (!invoice) throw new Error("INVOICE_NOT_FOUND");

        const receiptNumber = `REV-${new Date().getFullYear()}-${crypto
          .randomBytes(3)
          .toString("hex")
          .toUpperCase()}`;

        const reversal = await tx.payment.create({
          data: {
            receiptNumber,
            invoiceId: orig.invoiceId,
            amountEtb: orig.amountEtb,
            method: orig.method,
            referenceNumber: orig.referenceNumber,
            receivedById: user.id,
            isRefund: false,
            isReversal: true,
            reversedPaymentId: orig.id,
            notes: body.notes?.trim() || `Reversal of ${orig.receiptNumber}`,
          },
        });

        await tx.payment.update({
          where: { id: orig.id },
          data: { isReversed: true },
        });

        const delta = orig.isRefund ? orig.amountEtb : orig.amountEtb.negated();
        const newPaid = Prisma.Decimal.max(ZERO_ETB, invoice.paidEtb.plus(delta)).toDecimalPlaces(2);
        const newBalance = invoice.totalEtb.minus(newPaid).toDecimalPlaces(2);
        const newStatus = newPaid.lte(ZERO_ETB)
          ? "UNPAID"
          : newBalance.lte(ZERO_ETB)
          ? "PAID"
          : "PARTIAL";

        const updatedInvoice = await tx.invoice.update({
          where: { id: invoice.id },
          data: { paidEtb: newPaid, balanceEtb: newBalance, status: newStatus },
        });

        return { reversal, orig, invoiceBefore: invoice, updatedInvoice };
      });

      await recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "PAYMENT_REVERSAL",
        entityType: "Payment",
        entityId: reversalResult.reversal.id,
        referenceNumber: reversalResult.reversal.receiptNumber,
        amountEtb: toEtbNumber(reversalResult.orig.amountEtb),
        previousValue: {
          paidEtb: toEtbNumber(reversalResult.invoiceBefore.paidEtb),
          status: reversalResult.invoiceBefore.status,
        },
        newValue: {
          paidEtb: toEtbNumber(reversalResult.updatedInvoice.paidEtb),
          status: reversalResult.updatedInvoice.status,
          reversedReceipt: reversalResult.orig.receiptNumber,
        },
      });

      return NextResponse.json({
        reversal: {
          ...reversalResult.reversal,
          amountEtb: toEtbNumber(reversalResult.reversal.amountEtb),
        },
        updatedInvoice: serializeInvoice(reversalResult.updatedInvoice),
      });
    }

    // 5. Record Payment or Refund
    const { invoiceId, amountEtb, method, referenceNumber, isRefund, notes, idempotencyKey } = body;

    if (isRefund) {
      await requirePermission("billing:refund");
    }

    if (!invoiceId || amountEtb === undefined || amountEtb === null || amountEtb === "") {
      return NextResponse.json(
        { error: "Valid invoice and positive amount required." },
        { status: 400 }
      );
    }

    const amount = toDecimal(amountEtb);
    if (amount.lte(ZERO_ETB)) {
      return NextResponse.json(
        { error: "Payment amount must be greater than zero." },
        { status: 400 }
      );
    }

    const allowedMethods: PaymentMethod[] = [
      "CASH",
      "TELEBIRR",
      "CBE_BIRR",
      "BANK_TRANSFER",
      "POS_CARD",
    ];
    const payMethod: PaymentMethod = allowedMethods.includes(method) ? method : "CASH";
    const clinicSetting = await prisma.clinicSetting.findUnique({ where: { id: "default" } });
    const receiptPrefix = clinicSetting?.receiptPrefix || "RCP";
    const receiptNumber = `${receiptPrefix}-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      if (idempotencyKey) {
        const dup = await tx.payment.findUnique({ where: { idempotencyKey } });
        if (dup) throw new Error("DUPLICATE_PAYMENT");
      }

      // Acquire InnoDB row lock to prevent concurrent double-payment / overpayment races
      await tx.$queryRaw`SELECT id FROM Invoice WHERE id = ${invoiceId} FOR UPDATE`;

      const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice) throw new Error("INVOICE_NOT_FOUND");
      if (invoice.status === "VOID") throw new Error("INVOICE_VOID");
      if (invoice.status === "DRAFT") throw new Error("INVOICE_DRAFT");
      if (!isRefund && amount.gt(invoice.balanceEtb)) throw new Error("OVERPAYMENT");
      if (isRefund && amount.gt(invoice.paidEtb)) throw new Error("REFUND_EXCEEDS_PAID");

      const payment = await tx.payment.create({
        data: {
          receiptNumber,
          idempotencyKey: idempotencyKey || null,
          invoiceId,
          amountEtb: amount,
          method: payMethod,
          referenceNumber: referenceNumber?.trim() || null,
          receivedById: user.id,
          isRefund: Boolean(isRefund),
          notes: notes?.trim() || null,
        },
      });

      const newPaid = isRefund
        ? invoice.paidEtb.minus(amount).toDecimalPlaces(2)
        : invoice.paidEtb.plus(amount).toDecimalPlaces(2);
      const newBalance = invoice.totalEtb.minus(newPaid).toDecimalPlaces(2);
      const newStatus = isRefund
        ? newPaid.lte(ZERO_ETB)
          ? "REFUNDED"
          : "PARTIAL"
        : newBalance.lte(ZERO_ETB)
        ? "PAID"
        : "PARTIAL";

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paidEtb: newPaid,
          balanceEtb: newBalance,
          status: newStatus,
        },
      });

      return {
        invoiceBefore: invoice,
        payment: { ...payment, amountEtb: toEtbNumber(payment.amountEtb) },
        updatedInvoice: serializeInvoice(updatedInvoice),
      };
    });

    await Promise.all([
      recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: isRefund ? "PAYMENT_REFUND" : "PAYMENT_RECORD",
        entityType: "Payment",
        entityId: result.payment.id,
        ipAddress: getClientIp(req),
        details: { receiptNumber, amountEtb: toEtbNumber(amount), method: payMethod },
      }),
      recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: isRefund ? "PAYMENT_REFUND" : "PAYMENT_RECORD",
        entityType: "Payment",
        entityId: result.payment.id,
        referenceNumber: receiptNumber,
        amountEtb: toEtbNumber(amount),
        previousValue: {
          paidEtb: toEtbNumber(result.invoiceBefore.paidEtb),
          balanceEtb: toEtbNumber(result.invoiceBefore.balanceEtb),
        },
        newValue: {
          paidEtb: result.updatedInvoice.paidEtb,
          balanceEtb: result.updatedInvoice.balanceEtb,
          method: payMethod,
        },
      }),
    ]);

    return NextResponse.json({
      payment: result.payment,
      updatedInvoice: result.updatedInvoice,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid numeric amount." }, { status: 400 });
    if (msg === "INVOICE_NOT_FOUND") return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    if (msg === "PAYMENT_NOT_FOUND") return NextResponse.json({ error: "Payment not found." }, { status: 404 });
    if (msg === "ALREADY_REVERSED") return NextResponse.json({ error: "Payment has already been reversed." }, { status: 409 });
    if (msg === "DUPLICATE_PAYMENT") return NextResponse.json({ error: "Duplicate payment submission blocked." }, { status: 409 });
    if (msg === "INVOICE_VOID") return NextResponse.json({ error: "Cannot transact on a void invoice." }, { status: 409 });
    if (msg === "INVOICE_DRAFT") return NextResponse.json({ error: "Finalize draft invoice before recording payment." }, { status: 409 });
    if (msg === "OVERPAYMENT") return NextResponse.json({ error: "Payment exceeds remaining invoice balance." }, { status: 400 });
    if (msg === "REFUND_EXCEEDS_PAID") return NextResponse.json({ error: "Refund amount exceeds total paid on this invoice." }, { status: 400 });
    return NextResponse.json({ error: "Failed to process billing transaction" }, { status: 500 });
  }
}
