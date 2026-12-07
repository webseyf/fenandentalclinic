import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requirePermission("patients:view");
    const { id } = await context.params;
    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        appointments: {
          include: { dentist: { select: { fullName: true } }, chair: true },
          orderBy: { scheduledStart: "desc" },
        },
        visits: {
          include: { dentist: { select: { fullName: true } } },
          orderBy: { visitDate: "desc" },
        },
        toothRecords: { orderBy: { recordedAt: "desc" } },
        perioEntries: { orderBy: { recordedAt: "desc" } },
        treatmentPlans: {
          include: { dentist: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        },
        prescriptions: {
          include: { prescriber: { select: { fullName: true } } },
          orderBy: { issuedAt: "desc" },
        },
        documents: { orderBy: { uploadedAt: "desc" } },
        invoices: {
          include: { items: true, payments: true },
          orderBy: { issuedAt: "desc" },
        },
      },
    });
    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }
    return NextResponse.json({ patient });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load patient" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("patients:write");
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.patient.update({
      where: { id },
      data: {
        fullName: body.fullName,
        phone: body.phone,
        email: body.email || null,
        dateOfBirth: body.dateOfBirth || null,
        gender: body.gender || null,
        address: body.address || null,
        emergencyContactName: body.emergencyContactName || null,
        emergencyContactPhone: body.emergencyContactPhone || null,
        medicalHistory: body.medicalHistory || null,
        allergies: body.allergies || null,
        currentMedications: body.currentMedications || null,
        medicalAlerts: body.medicalAlerts || null,
        dentalHistory: body.dentalHistory || null,
        notes: body.notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "PATIENT_UPDATE",
      entityType: "Patient",
      entityId: updated.id,
    });

    return NextResponse.json({ patient: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update patient" }, { status: 500 });
  }
}

