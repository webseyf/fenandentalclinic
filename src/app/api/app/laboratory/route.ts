import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  LabCaseCategory,
  LabCaseStatus,
  LabPriority,
  PaymentMethod,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  recordFinancialAudit,
  requireAnyPermission,
  requirePermission,
} from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

const LAB_STORAGE_DIR = path.join(process.cwd(), "storage", "lab-files");
const ALLOWED_MIMES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

const VALID_STATUSES: LabCaseStatus[] = [
  "CREATED",
  "AWAITING_LAB_ASSIGNMENT",
  "SENT_TO_LAB",
  "IN_PROGRESS",
  "QUALITY_REVIEW",
  "READY_FOR_DELIVERY",
  "RECEIVED_BY_CLINIC",
  "READY_FOR_FITTING",
  "FITTED_COMPLETED",
  "CANCELLED",
];

const VALID_CATEGORIES: LabCaseCategory[] = [
  "CROWN",
  "BRIDGE",
  "DENTURE",
  "PARTIAL_DENTURE",
  "IMPLANT_RESTORATION",
  "VENEER",
  "ORTHODONTIC_APPLIANCE",
  "OTHER",
];

const VALID_PRIORITIES: LabPriority[] = ["NORMAL", "URGENT", "RUSH"];

export async function GET() {
  try {
    await requireAnyPermission(["lab:manage", "lab:finance"]);
    const [cases, laboratories, patients, dentists] = await Promise.all([
      prisma.labCase.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
          dentist: { select: { id: true, fullName: true, phone: true } },
          laboratory: true,
          statusHistory: {
            include: { changedBy: { select: { fullName: true } } },
            orderBy: { changedAt: "desc" },
          },
          attachments: { orderBy: { uploadedAt: "desc" } },
          payments: {
            include: { paidBy: { select: { fullName: true } } },
            orderBy: { paidAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.dentalLaboratory.findMany({ orderBy: { name: "asc" } }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true, phone: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.user.findMany({
        where: { isActive: true, OR: [{ isDentist: true }, { role: "DENTIST" }] },
        select: { id: true, fullName: true },
        orderBy: { fullName: "asc" },
      }),
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);

    return NextResponse.json({
      cases: cases.map((c) => ({
        ...c,
        estimatedCostEtb: toEtbNumber(c.estimatedCostEtb),
        actualCostEtb: toEtbNumber(c.actualCostEtb),
        paidEtb: toEtbNumber(c.paidEtb),
        isDelayed:
          Boolean(c.expectedDelivery) &&
          c.expectedDelivery! < todayStr &&
          !["RECEIVED_BY_CLINIC", "READY_FOR_FITTING", "FITTED_COMPLETED", "CANCELLED"].includes(
            c.status
          ),
        payments: c.payments.map((p) => ({
          ...p,
          amountEtb: toEtbNumber(p.amountEtb),
        })),
      })),
      laboratories,
      patients,
      dentists,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load lab cases" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("lab:manage");
    const contentType = req.headers.get("content-type") || "";

    // Upload case attachment
    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const labCaseId = String(form.get("labCaseId") || "");
      const title = String(form.get("title") || "");
      const attachmentType = String(form.get("attachmentType") || "OTHER");
      const file = form.get("file");

      if (!labCaseId || !title.trim() || !(file instanceof File)) {
        return NextResponse.json(
          { error: "Lab case, title, and file are required." },
          { status: 400 }
        );
      }
      if (!ALLOWED_MIMES[file.type]) {
        return NextResponse.json(
          { error: "Allowed attachment types: JPEG, PNG, WebP, PDF." },
          { status: 400 }
        );
      }
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
      }

      await fs.mkdir(LAB_STORAGE_DIR, { recursive: true });
      const fileKey = `${crypto.randomUUID()}${ALLOWED_MIMES[file.type]}`;
      await fs.writeFile(
        path.join(LAB_STORAGE_DIR, fileKey),
        Buffer.from(await file.arrayBuffer())
      );

      const attachment = await prisma.labCaseAttachment.create({
        data: {
          labCaseId,
          title: title.trim(),
          attachmentType,
          fileKey,
          mimeType: file.type,
        },
      });
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "LAB_CASE_ATTACHMENT",
        entityType: "LabCase",
        entityId: labCaseId,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ attachment }, { status: 201 });
    }

    const body = await req.json();

    // Create partner dental laboratory
    if (body.kind === "laboratory") {
      if (!body.name?.trim()) {
        return NextResponse.json({ error: "Laboratory name is required." }, { status: 400 });
      }
      const lab = await prisma.dentalLaboratory.create({
        data: {
          name: body.name.trim(),
          contactPerson: body.contactPerson?.trim() || null,
          phone: body.phone?.trim() || null,
          email: body.email?.trim() || null,
          address: body.address?.trim() || null,
          specialties: body.specialties?.trim() || null,
          defaultTurnaroundDays: Math.max(1, Number(body.defaultTurnaroundDays) || 5),
          notes: body.notes?.trim() || null,
        },
      });
      return NextResponse.json({ laboratory: lab }, { status: 201 });
    }

    if (!body.patientId || !body.procedure?.trim()) {
      return NextResponse.json(
        { error: "Patient and procedure description are required." },
        { status: 400 }
      );
    }

    const estimatedCost = toDecimal(body.estimatedCostEtb ?? body.costEtb ?? 0);
    const actualCost = toDecimal(body.actualCostEtb ?? body.estimatedCostEtb ?? body.costEtb ?? 0);
    if (estimatedCost.lt(ZERO_ETB) || actualCost.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Lab cost cannot be negative." }, { status: 400 });
    }

    let laboratoryName = body.laboratoryName?.trim() || "Unassigned";
    const laboratoryId: string | null = body.laboratoryId || null;
    if (laboratoryId) {
      const lab = await prisma.dentalLaboratory.findUnique({ where: { id: laboratoryId } });
      if (lab) laboratoryName = lab.name;
    }

    const initialStatus: LabCaseStatus = laboratoryId
      ? body.status && VALID_STATUSES.includes(body.status)
        ? body.status
        : "SENT_TO_LAB"
      : "AWAITING_LAB_ASSIGNMENT";

    const caseNumber = `LAB-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    if (body.caseType && !VALID_CATEGORIES.includes(body.caseType)) {
      return NextResponse.json({ error: "Invalid laboratory case category." }, { status: 400 });
    }
    if (body.priority && !VALID_PRIORITIES.includes(body.priority)) {
      return NextResponse.json({ error: "Invalid laboratory priority." }, { status: 400 });
    }

    const labCase = await prisma.labCase.create({
      data: {
        caseNumber,
        patientId: body.patientId,
        dentistId: body.dentistId || user.id,
        laboratoryId,
        laboratoryName,
        caseType: (body.caseType as LabCaseCategory) || "CROWN",
        procedure: body.procedure.trim(),
        teeth: body.teeth?.trim() || null,
        shade: body.shade?.trim() || null,
        priority: (body.priority as LabPriority) || "NORMAL",
        submissionDate: body.submissionDate || new Date().toISOString().slice(0, 10),
        expectedDelivery: body.expectedDelivery || null,
        status: initialStatus,
        clinicalInstructions: body.clinicalInstructions?.trim() || null,
        notes: body.notes?.trim() || null,
        estimatedCostEtb: estimatedCost,
        actualCostEtb: actualCost,
        statusHistory: {
          create: {
            toStatus: initialStatus,
            changedById: user.id,
            notes: "Case created",
          },
        },
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "LAB_CASE_CREATE",
      entityType: "LabCase",
      entityId: labCase.id,
      ipAddress: getClientIp(req),
      details: { caseNumber },
    });

    return NextResponse.json(
      {
        labCase: {
          ...labCase,
          estimatedCostEtb: toEtbNumber(labCase.estimatedCostEtb),
          actualCostEtb: toEtbNumber(labCase.actualCostEtb),
          paidEtb: toEtbNumber(labCase.paidEtb),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid cost amount." }, { status: 400 });
    return NextResponse.json({ error: "Failed to create lab case" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const body = await req.json();
    const user =
      body.action === "payment"
        ? await requirePermission("lab:finance")
        : await requirePermission("lab:manage");

    if (!body.id) {
      return NextResponse.json({ error: "Lab case id is required." }, { status: 400 });
    }

    const existing = await prisma.labCase.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: "Lab case not found." }, { status: 404 });
    }

    // Record payment against laboratory case
    if (body.action === "payment") {
      await requirePermission("lab:finance");
      const amount = toDecimal(body.amountEtb ?? 0);
      if (amount.lte(ZERO_ETB)) {
        return NextResponse.json({ error: "Payment amount must be positive." }, { status: 400 });
      }
      const method: PaymentMethod = body.method || "BANK_TRANSFER";

      const result = await prisma.$transaction(async (tx) => {
        const newPaid = existing.paidEtb.plus(amount).toDecimalPlaces(2);
        const targetCost = existing.actualCostEtb.gt(ZERO_ETB)
          ? existing.actualCostEtb
          : existing.estimatedCostEtb;
        const paymentStatus =
          targetCost.gt(ZERO_ETB) && newPaid.gte(targetCost) ? "PAID" : "PARTIAL";

        let expenseId: string | null = null;
        if (body.recordAsExpense !== false) {
          let labCat = await tx.expenseCategory.findFirst({
            where: { name: { contains: "Laboratory" } },
          });
          if (!labCat) {
            labCat = await tx.expenseCategory.create({
              data: { name: "Dental Laboratory Fees" },
            });
          }
          const expenseNumber = `EXP-${new Date().getFullYear()}-${crypto
            .randomBytes(3)
            .toString("hex")
            .toUpperCase()}`;
          const exp = await tx.expense.create({
            data: {
              expenseNumber,
              categoryId: labCat.id,
              description: `Lab Case ${existing.caseNumber}: ${existing.procedure}`,
              amountEtb: amount,
              method,
              supplierOrRecipient: existing.laboratoryName,
              referenceNumber: body.referenceNumber?.trim() || null,
              status: "APPROVED",
              recordedById: user.id,
              approvedById: user.id,
              approvedAt: new Date(),
            },
          });
          expenseId = exp.id;
        }

        const payment = await tx.labCasePayment.create({
          data: {
            labCaseId: existing.id,
            amountEtb: amount,
            method,
            referenceNumber: body.referenceNumber?.trim() || null,
            expenseId,
            paidById: user.id,
            notes: body.notes?.trim() || null,
          },
        });

        const updatedCase = await tx.labCase.update({
          where: { id: existing.id },
          data: { paidEtb: newPaid, paymentStatus },
        });

        return { payment, updatedCase };
      });

      await recordFinancialAudit({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: "LAB_CASE_PAYMENT",
        entityType: "LabCase",
        entityId: existing.id,
        referenceNumber: existing.caseNumber,
        amountEtb: toEtbNumber(amount),
        newValue: {
          paidEtb: toEtbNumber(result.updatedCase.paidEtb),
          paymentStatus: result.updatedCase.paymentStatus,
        },
      });

      return NextResponse.json({
        labCase: {
          ...result.updatedCase,
          estimatedCostEtb: toEtbNumber(result.updatedCase.estimatedCostEtb),
          actualCostEtb: toEtbNumber(result.updatedCase.actualCostEtb),
          paidEtb: toEtbNumber(result.updatedCase.paidEtb),
        },
      });
    }

    const nextStatus: LabCaseStatus = body.status || existing.status;
    if (!VALID_STATUSES.includes(nextStatus)) {
      return NextResponse.json({ error: "Invalid laboratory case status." }, { status: 400 });
    }

    let laboratoryName = existing.laboratoryName;
    if (body.laboratoryId) {
      const lab = await prisma.dentalLaboratory.findUnique({ where: { id: body.laboratoryId } });
      if (lab) laboratoryName = lab.name;
    } else if (body.laboratoryName?.trim()) {
      laboratoryName = body.laboratoryName.trim();
    }

    if (body.caseType && !VALID_CATEGORIES.includes(body.caseType)) {
      return NextResponse.json({ error: "Invalid laboratory case category." }, { status: 400 });
    }
    if (body.priority && !VALID_PRIORITIES.includes(body.priority)) {
      return NextResponse.json({ error: "Invalid laboratory priority." }, { status: 400 });
    }

    const actualCost =
      body.actualCostEtb !== undefined ? toDecimal(body.actualCostEtb) : existing.actualCostEtb;
    const estimatedCost =
      body.estimatedCostEtb !== undefined
        ? toDecimal(body.estimatedCostEtb)
        : existing.estimatedCostEtb;
    if (actualCost.lt(ZERO_ETB) || estimatedCost.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Costs cannot be negative." }, { status: 400 });
    }

    const targetCost = actualCost.gt(ZERO_ETB) ? actualCost : estimatedCost;
    const paymentStatus =
      existing.paidEtb.lte(ZERO_ETB)
        ? "UNPAID"
        : targetCost.gt(ZERO_ETB) && existing.paidEtb.gte(targetCost)
        ? "PAID"
        : "PARTIAL";

    const updated = await prisma.$transaction(async (tx) => {
      if (nextStatus !== existing.status) {
        await tx.labCaseStatusHistory.create({
          data: {
            labCaseId: existing.id,
            fromStatus: existing.status,
            toStatus: nextStatus,
            changedById: user.id,
            notes: body.statusNote?.trim() || null,
          },
        });
      }

      return tx.labCase.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          caseType: body.caseType ? (body.caseType as LabCaseCategory) : undefined,
          procedure: body.procedure?.trim() ? body.procedure.trim() : undefined,
          teeth: body.teeth !== undefined ? body.teeth?.trim() || null : undefined,
          shade: body.shade !== undefined ? body.shade?.trim() || null : undefined,
          priority: body.priority ? (body.priority as LabPriority) : undefined,
          laboratoryId: body.laboratoryId !== undefined ? body.laboratoryId || null : undefined,
          laboratoryName,
          expectedDelivery:
            body.expectedDelivery !== undefined ? body.expectedDelivery || null : undefined,
          laboratoryNotes:
            body.laboratoryNotes !== undefined ? body.laboratoryNotes?.trim() || null : undefined,
          clinicalInstructions:
            body.clinicalInstructions !== undefined
              ? body.clinicalInstructions?.trim() || null
              : undefined,
          estimatedCostEtb: estimatedCost,
          actualCostEtb: actualCost,
          paymentStatus,
          completedAt: nextStatus === "FITTED_COMPLETED" ? new Date() : existing.completedAt,
        },
      });
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "LAB_CASE_UPDATE",
      entityType: "LabCase",
      entityId: updated.id,
      ipAddress: getClientIp(req),
      details: { status: updated.status },
    });

    return NextResponse.json({
      labCase: {
        ...updated,
        estimatedCostEtb: toEtbNumber(updated.estimatedCostEtb),
        actualCostEtb: toEtbNumber(updated.actualCostEtb),
        paidEtb: toEtbNumber(updated.paidEtb),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid numeric amount." }, { status: 400 });
    return NextResponse.json({ error: "Failed to update lab case" }, { status: 500 });
  }
}
