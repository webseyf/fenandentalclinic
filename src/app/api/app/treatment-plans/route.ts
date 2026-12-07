import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("clinical:view");
    const [plans, patients, dentists] = await Promise.all([
      prisma.treatmentPlan.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true } },
          dentist: { select: { id: true, fullName: true } },
          invoices: { select: { id: true, invoiceNumber: true, status: true, balanceEtb: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.user.findMany({
        where: { role: { in: ["DENTIST", "SUPER_ADMIN"] }, isActive: true },
        select: { id: true, fullName: true },
      }),
    ]);
    return NextResponse.json({ plans, patients, dentists });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load treatment plans" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requirePermission("treatment_plans:write");
    const body = await req.json();

    const plan = await prisma.treatmentPlan.create({
      data: {
        patientId: body.patientId,
        dentistId: body.dentistId || user.id,
        title: body.title,
        diagnosis: body.diagnosis || null,
        affectedTeeth: body.affectedTeeth || null,
        procedureName: body.procedureName,
        priority: body.priority || "ROUTINE",
        estimatedCostEtb: Number(body.estimatedCostEtb) || 0,
        sessionsPlanned: Number(body.sessionsPlanned) || 1,
        status: body.status || "PROPOSED",
        notes: body.notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "TREATMENT_PLAN_CREATE",
      entityType: "TreatmentPlan",
      entityId: plan.id,
    });

    return NextResponse.json({ plan }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to create treatment plan" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requirePermission("treatment_plans:write");
    const body = await req.json();

    if (body.generateInvoice) {
      const plan = await prisma.treatmentPlan.findUniqueOrThrow({ where: { id: body.id } });
      const count = await prisma.invoice.count();
      const invoiceNumber = `INV-2026-${String(count + 1).padStart(4, "0")}`;
      const inv = await prisma.invoice.create({
        data: {
          invoiceNumber,
          patientId: plan.patientId,
          treatmentPlanId: plan.id,
          subtotalEtb: plan.estimatedCostEtb,
          discountEtb: 0,
          totalEtb: plan.estimatedCostEtb,
          paidEtb: 0,
          balanceEtb: plan.estimatedCostEtb,
          status: "UNPAID",
          items: {
            create: [
              {
                description: plan.procedureName,
                toothRef: plan.affectedTeeth || null,
                quantity: 1,
                unitPrice: plan.estimatedCostEtb,
                lineTotal: plan.estimatedCostEtb,
              },
            ],
          },
        },
      });
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "INVOICE_FROM_PLAN",
        entityType: "Invoice",
        entityId: inv.id,
        details: { treatmentPlanId: plan.id },
      });
      return NextResponse.json({ invoice: inv });
    }

    const plan = await prisma.treatmentPlan.update({
      where: { id: body.id },
      data: {
        status: body.status || undefined,
        patientConsent: body.patientConsent !== undefined ? Boolean(body.patientConsent) : undefined,
        consentSignedAt: body.patientConsent ? new Date() : undefined,
        sessionsCompleted:
          body.sessionsCompleted !== undefined ? Number(body.sessionsCompleted) : undefined,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "TREATMENT_PLAN_UPDATE",
      entityType: "TreatmentPlan",
      entityId: plan.id,
      details: { status: plan.status, patientConsent: plan.patientConsent },
    });

    return NextResponse.json({ plan });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update treatment plan" }, { status: 500 });
  }
}

