import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("clinical:view");
    const [prescriptions, patients] = await Promise.all([
      prisma.prescription.findMany({
        include: {
          patient: {
            select: {
              id: true,
              patientCode: true,
              fullName: true,
              phone: true,
              dateOfBirth: true,
              allergies: true,
            },
          },
          prescriber: { select: { fullName: true, specialty: true } },
        },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true, phone: true },
        orderBy: { fullName: "asc" },
      }),
    ]);
    return NextResponse.json({ prescriptions, patients });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load prescriptions" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requirePermission("prescriptions:issue");
    const body = await req.json();

    if (!body.patientId || !body.medication || !body.dosage || !body.frequency || !body.duration) {
      return NextResponse.json(
        { error: "Patient, medication, dosage, frequency, and duration are required." },
        { status: 400 }
      );
    }

    const rx = await prisma.prescription.create({
      data: {
        patientId: body.patientId,
        prescriberId: user.id,
        medication: body.medication,
        dosage: body.dosage,
        frequency: body.frequency,
        duration: body.duration,
        instructions: body.instructions || null,
        notes: body.notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "PRESCRIPTION_ISSUE",
      entityType: "Prescription",
      entityId: rx.id,
      details: { patientId: body.patientId, medication: body.medication },
    });

    return NextResponse.json({ prescription: rx }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to issue prescription" }, { status: 500 });
  }
}

