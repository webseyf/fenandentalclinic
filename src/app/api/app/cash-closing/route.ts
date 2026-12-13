import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  recordFinancialAudit,
  requirePermission,
} from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

async function computeCashActivity(dateStr: string) {
  const start = new Date(`${dateStr}T00:00:00.000`);
  const end = new Date(`${dateStr}T23:59:59.999`);

  const [cashPayments, cashExpenses, lastClosing] = await Promise.all([
    prisma.payment.findMany({
      where: {
        method: "CASH",
        paidAt: { gte: start, lte: end },
      },
    }),
    prisma.expense.findMany({
      where: {
        method: "CASH",
        status: "APPROVED",
        expenseDate: { gte: start, lte: end },
      },
    }),
    prisma.dailyCashClosing.findFirst({
      orderBy: { closedAt: "desc" },
    }),
  ]);

  let cashReceipts = ZERO_ETB;
  let cashRefunds = ZERO_ETB;
  for (const p of cashPayments) {
    if (p.isRefund || p.isReversal) {
      cashRefunds = cashRefunds.plus(p.amountEtb);
    } else {
      cashReceipts = cashReceipts.plus(p.amountEtb);
    }
  }
  const cashExpensesTotal = cashExpenses.reduce((sum, e) => sum.plus(e.amountEtb), ZERO_ETB);
  const suggestedOpening = lastClosing ? lastClosing.actualCountedEtb : ZERO_ETB;

  return {
    cashReceipts,
    cashRefunds,
    cashExpensesTotal,
    suggestedOpening,
  };
}

export async function GET(req: Request) {
  try {
    await requirePermission("billing:view");
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get("date") || new Date().toISOString().slice(0, 10);

    const [activity, closings] = await Promise.all([
      computeCashActivity(dateStr),
      prisma.dailyCashClosing.findMany({
        include: { closedBy: { select: { fullName: true } } },
        orderBy: { closedAt: "desc" },
        take: 30,
      }),
    ]);

    return NextResponse.json({
      date: dateStr,
      summary: {
        suggestedOpeningEtb: toEtbNumber(activity.suggestedOpening),
        cashReceiptsEtb: toEtbNumber(activity.cashReceipts),
        cashRefundsEtb: toEtbNumber(activity.cashRefunds),
        cashExpensesEtb: toEtbNumber(activity.cashExpensesTotal),
      },
      closings: closings.map((c) => ({
        ...c,
        openingBalanceEtb: toEtbNumber(c.openingBalanceEtb),
        cashReceiptsEtb: toEtbNumber(c.cashReceiptsEtb),
        cashRefundsEtb: toEtbNumber(c.cashRefundsEtb),
        cashExpensesEtb: toEtbNumber(c.cashExpensesEtb),
        expectedClosingEtb: toEtbNumber(c.expectedClosingEtb),
        actualCountedEtb: toEtbNumber(c.actualCountedEtb),
        varianceEtb: toEtbNumber(c.varianceEtb),
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load daily cash closing" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("closing:manage");
    const body = await req.json();

    const closingDate = body.closingDate || new Date().toISOString().slice(0, 10);
    const openingBalance = toDecimal(body.openingBalanceEtb ?? 0);
    const actualCounted = toDecimal(body.actualCountedEtb ?? 0);

    if (openingBalance.lt(ZERO_ETB) || actualCounted.lt(ZERO_ETB)) {
      return NextResponse.json(
        { error: "Cash balances cannot be negative." },
        { status: 400 }
      );
    }

    const activity = await computeCashActivity(closingDate);
    const expectedClosing = openingBalance
      .plus(activity.cashReceipts)
      .minus(activity.cashRefunds)
      .minus(activity.cashExpensesTotal)
      .toDecimalPlaces(2);
    const variance = actualCounted.minus(expectedClosing).toDecimalPlaces(2);

    const closingNumber = `CLS-${closingDate.replace(/-/g, "")}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;

    const closing = await prisma.dailyCashClosing.create({
      data: {
        closingNumber,
        closingDate,
        openingBalanceEtb: openingBalance,
        cashReceiptsEtb: activity.cashReceipts,
        cashRefundsEtb: activity.cashRefunds,
        cashExpensesEtb: activity.cashExpensesTotal,
        expectedClosingEtb: expectedClosing,
        actualCountedEtb: actualCounted,
        varianceEtb: variance,
        notes: body.notes?.trim() || null,
        closedById: user.id,
      },
    });

    await Promise.all([
      recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "DAILY_CASH_CLOSING",
        entityType: "DailyCashClosing",
        entityId: closing.id,
        ipAddress: getClientIp(req),
        details: {
          closingNumber,
          expectedClosingEtb: toEtbNumber(expectedClosing),
          actualCountedEtb: toEtbNumber(actualCounted),
          varianceEtb: toEtbNumber(variance),
        },
      }),
      recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "DAILY_CASH_CLOSING",
        entityType: "DailyCashClosing",
        entityId: closing.id,
        referenceNumber: closingNumber,
        amountEtb: toEtbNumber(actualCounted),
        newValue: {
          closingDate,
          expectedClosingEtb: toEtbNumber(expectedClosing),
          actualCountedEtb: toEtbNumber(actualCounted),
          varianceEtb: toEtbNumber(variance),
        },
      }),
    ]);

    return NextResponse.json(
      {
        closing: {
          ...closing,
          openingBalanceEtb: toEtbNumber(closing.openingBalanceEtb),
          cashReceiptsEtb: toEtbNumber(closing.cashReceiptsEtb),
          cashRefundsEtb: toEtbNumber(closing.cashRefundsEtb),
          cashExpensesEtb: toEtbNumber(closing.cashExpensesEtb),
          expectedClosingEtb: toEtbNumber(closing.expectedClosingEtb),
          actualCountedEtb: toEtbNumber(closing.actualCountedEtb),
          varianceEtb: toEtbNumber(closing.varianceEtb),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid numeric balance." }, { status: 400 });
    return NextResponse.json({ error: "Failed to record daily cash closing" }, { status: 500 });
  }
}

