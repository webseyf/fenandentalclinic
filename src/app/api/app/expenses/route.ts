import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ExpenseStatus, PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  recordFinancialAudit,
  requirePermission,
} from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

const EXPENSE_STORAGE_DIR = path.join(process.cwd(), "storage", "expenses");
const ALLOWED_MIMES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export async function GET() {
  try {
    await requirePermission("expenses:view");
    const [expenses, categories] = await Promise.all([
      prisma.expense.findMany({
        include: {
          category: { select: { id: true, name: true } },
          recordedBy: { select: { fullName: true } },
          approvedBy: { select: { fullName: true } },
        },
        orderBy: { expenseDate: "desc" },
      }),
      prisma.expenseCategory.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      expenses: expenses.map((e) => ({
        ...e,
        amountEtb: toEtbNumber(e.amountEtb),
      })),
      categories,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load expenses" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("expenses:write");
    const contentType = req.headers.get("content-type") || "";

    let kind = "expense";
    let categoryId = "";
    let description = "";
    let amountInput: string | number = 0;
    let method = "CASH";
    let expenseDate = "";
    let supplierOrRecipient = "";
    let referenceNumber = "";
    let notes = "";
    let attachmentKey: string | null = null;
    let attachmentMime: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      categoryId = String(form.get("categoryId") || "");
      description = String(form.get("description") || "");
      amountInput = String(form.get("amountEtb") || "0");
      method = String(form.get("method") || "CASH");
      expenseDate = String(form.get("expenseDate") || "");
      supplierOrRecipient = String(form.get("supplierOrRecipient") || "");
      referenceNumber = String(form.get("referenceNumber") || "");
      notes = String(form.get("notes") || "");
      const file = form.get("receipt");
      if (file instanceof File && file.size > 0) {
        if (!ALLOWED_MIMES[file.type]) {
          return NextResponse.json(
            { error: "Receipt must be JPEG, PNG, WebP, or PDF." },
            { status: 400 }
          );
        }
        if (file.size > 10 * 1024 * 1024) {
          return NextResponse.json({ error: "Receipt exceeds 10 MB limit." }, { status: 400 });
        }
        await fs.mkdir(EXPENSE_STORAGE_DIR, { recursive: true });
        attachmentKey = `${crypto.randomUUID()}${ALLOWED_MIMES[file.type]}`;
        attachmentMime = file.type;
        await fs.writeFile(
          path.join(EXPENSE_STORAGE_DIR, attachmentKey),
          Buffer.from(await file.arrayBuffer())
        );
      }
    } else {
      const body = await req.json();
      kind = body.kind || "expense";
      if (kind === "category") {
        if (!body.name?.trim()) {
          return NextResponse.json({ error: "Category name is required." }, { status: 400 });
        }
        const cat = await prisma.expenseCategory.create({
          data: {
            name: body.name.trim(),
            description: body.description?.trim() || null,
          },
        });
        return NextResponse.json({ category: cat }, { status: 201 });
      }
      categoryId = body.categoryId || "";
      description = body.description || "";
      amountInput = body.amountEtb ?? 0;
      method = body.method || "CASH";
      expenseDate = body.expenseDate || "";
      supplierOrRecipient = body.supplierOrRecipient || "";
      referenceNumber = body.referenceNumber || "";
      notes = body.notes || "";
    }

    if (!categoryId || !description.trim()) {
      return NextResponse.json(
        { error: "Expense category and description are required." },
        { status: 400 }
      );
    }

    const amount = toDecimal(amountInput);
    if (amount.lte(ZERO_ETB)) {
      return NextResponse.json(
        { error: "Expense amount must be greater than zero." },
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
    const payMethod: PaymentMethod = allowedMethods.includes(method as PaymentMethod)
      ? (method as PaymentMethod)
      : "CASH";

    const clinicSetting = await prisma.clinicSetting.findUnique({ where: { id: "default" } });
    const canSelfApprove =
      !clinicSetting?.requireApprovalForExpenses ||
      user.permissions.includes("expenses:approve");

    const expenseNumber = `EXP-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const created = await prisma.expense.create({
      data: {
        expenseNumber,
        categoryId,
        description: description.trim(),
        amountEtb: amount,
        method: payMethod,
        expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
        supplierOrRecipient: supplierOrRecipient?.trim() || null,
        referenceNumber: referenceNumber?.trim() || null,
        attachmentKey,
        attachmentMime,
        status: canSelfApprove ? "APPROVED" : "PENDING",
        recordedById: user.id,
        approvedById: canSelfApprove ? user.id : null,
        approvedAt: canSelfApprove ? new Date() : null,
        notes: notes?.trim() || null,
      },
      include: { category: { select: { id: true, name: true } } },
    });

    await Promise.all([
      recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "EXPENSE_CREATE",
        entityType: "Expense",
        entityId: created.id,
        ipAddress: getClientIp(req),
        details: { expenseNumber, amountEtb: toEtbNumber(amount), status: created.status },
      }),
      recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "EXPENSE_CREATE",
        entityType: "Expense",
        entityId: created.id,
        referenceNumber: expenseNumber,
        amountEtb: toEtbNumber(amount),
        newValue: {
          category: created.category.name,
          method: payMethod,
          status: created.status,
        },
      }),
    ]);

    return NextResponse.json(
      { expense: { ...created, amountEtb: toEtbNumber(created.amountEtb) } },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid expense amount." }, { status: 400 });
    return NextResponse.json({ error: "Failed to record expense" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("expenses:approve");
    const body = await req.json();
    const { id, status, notes } = body as { id: string; status: ExpenseStatus; notes?: string };

    if (!id || !["APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Valid expense id and status required." }, { status: 400 });
    }

    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Expense not found." }, { status: 404 });
    }

    const updated = await prisma.expense.update({
      where: { id },
      data: {
        status,
        approvedById: user.id,
        approvedAt: new Date(),
        notes: notes !== undefined ? notes?.trim() || existing.notes : existing.notes,
      },
    });

    await recordFinancialAudit({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: `EXPENSE_${status}`,
      entityType: "Expense",
      entityId: updated.id,
      referenceNumber: updated.expenseNumber,
      amountEtb: toEtbNumber(updated.amountEtb),
      previousValue: { status: existing.status },
      newValue: { status },
    });

    return NextResponse.json({
      expense: { ...updated, amountEtb: toEtbNumber(updated.amountEtb) },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update expense status" }, { status: 500 });
  }
}

