import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("billing:view");
    const [invoices, patients, services] = await Promise.all([
      prisma.invoice.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
          items: true,
          payments: {
            include: { receivedBy: { select: { fullName: true } } },
            orderBy: { paidAt: "desc" },
          },
        },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.serviceCatalog.findMany({ where: { isActive: true } }),
    ]);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayPayments = await prisma.payment.findMany({
      where: { paidAt: { gte: startOfDay } },
    });

    const dailyClosing = todayPayments.reduce<Record<string, number>>((acc, p) => {
      const amt = p.isRefund ? -p.amountEtb : p.amountEtb;
      acc[p.method] = (acc[p.method] || 0) + amt;
      return acc;
    }, {});

    return NextResponse.json({ invoices, patients, services, dailyClosing });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
    const { patientId, items, discountEtb, discountReason, notes } = body as {
      patientId: string;
      items: { description: string; toothRef?: string; quantity: number; unitPrice: number }[];
      discountEtb?: number;
      discountReason?: string;
      notes?: string;
    };

    if (!patientId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Patient and at least one invoice line item are required." },
        { status: 400 }
      );
    }

    for (const it of items) {
      if (!it.description?.trim() || Number(it.quantity) <= 0 || Number(it.unitPrice) < 0) {
        return NextResponse.json(
          { error: "Each line item must have a description, positive quantity, and non-negative price." },
          { status: 400 }
        );
      }
    }

    const discount = Number(discountEtb) || 0;
    if (discount < 0) {
      return NextResponse.json({ error: "Discount cannot be negative." }, { status: 400 });
    }
    if (discount > 0) {
      await requirePermission("billing:discount");
    }

    const subtotal = items.reduce(
      (sum, it) => sum + Number(it.quantity) * Number(it.unitPrice),
      0
    );
    if (discount > subtotal) {
      return NextResponse.json(
        { error: "Discount cannot exceed invoice subtotal." },
        { status: 400 }
      );
    }

    const total = subtotal - discount;
    const invoiceNumber = `INV-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const invoice = await prisma.$transaction(async (tx) => {
      return tx.invoice.create({
        data: {
          invoiceNumber,
          patientId,
          subtotalEtb: subtotal,
          discountEtb: discount,
          discountReason: discountReason?.trim() || null,
          totalEtb: total,
          paidEtb: 0,
          balanceEtb: total,
          status: total === 0 ? "PAID" : "UNPAID",
          notes: notes?.trim() || null,
          items: {
            create: items.map((it) => ({
              description: it.description.trim(),
              toothRef: it.toothRef || null,
              quantity: Number(it.quantity),
              unitPrice: Number(it.unitPrice),
              lineTotal: Number(it.quantity) * Number(it.unitPrice),
            })),
          },
        },
      });
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "INVOICE_CREATE",
      entityType: "Invoice",
      entityId: invoice.id,
      details: { invoiceNumber, subtotalEtb: subtotal, discountEtb: discount, totalEtb: total },
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("billing:write");
    const body = await req.json();
    const { invoiceId, amountEtb, method, referenceNumber, isRefund, notes } = body;

    if (isRefund) {
      await requirePermission("billing:refund");
    }

    const amount = Number(amountEtb);
    if (!invoiceId || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Valid invoice and positive amount required." },
        { status: 400 }
      );
    }

    const allowedMethods = ["CASH", "TELEBIRR", "CBE_BIRR", "BANK_TRANSFER", "POS_CARD"];
    const payMethod = allowedMethods.includes(method) ? method : "CASH";
    const receiptNumber = `RCP-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice) {
        throw new Error("INVOICE_NOT_FOUND");
      }
      if (invoice.status === "VOID") {
        throw new Error("INVOICE_VOID");
      }
      if (!isRefund && amount > invoice.balanceEtb) {
        throw new Error("OVERPAYMENT");
      }
      if (isRefund && amount > invoice.paidEtb) {
        throw new Error("REFUND_EXCEEDS_PAID");
      }

      const payment = await tx.payment.create({
        data: {
          receiptNumber,
          invoiceId,
          amountEtb: amount,
          method: payMethod,
          referenceNumber: referenceNumber?.trim() || null,
          receivedById: user.id,
          isRefund: Boolean(isRefund),
          notes: notes?.trim() || null,
        },
      });

      const newPaid = isRefund ? invoice.paidEtb - amount : invoice.paidEtb + amount;
      const newBalance = invoice.totalEtb - newPaid;
      const newStatus = isRefund
        ? newPaid <= 0
          ? "REFUNDED"
          : "PARTIAL"
        : newBalance <= 0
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

      return { payment, updatedInvoice };
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: isRefund ? "PAYMENT_REFUND" : "PAYMENT_RECORD",
      entityType: "Payment",
      entityId: result.payment.id,
      details: { receiptNumber, amountEtb: amount, method: payMethod },
    });

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVOICE_NOT_FOUND") return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    if (msg === "INVOICE_VOID") return NextResponse.json({ error: "Cannot transact on a void invoice." }, { status: 409 });
    if (msg === "OVERPAYMENT") return NextResponse.json({ error: "Payment exceeds remaining invoice balance." }, { status: 400 });
    if (msg === "REFUND_EXCEEDS_PAID") return NextResponse.json({ error: "Refund amount exceeds total paid on this invoice." }, { status: 400 });
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}
