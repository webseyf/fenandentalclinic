import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    await requirePermission("patients:view");
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";

    const patients = await prisma.patient.findMany({
      where: q
        ? {
            OR: [
              { fullName: { contains: q } },
              { phone: { contains: q } },
              { patientCode: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ patients });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load patients" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requirePermission("patients:write");
    const body = await req.json();
    const {
      fullName,
      phone,
      email,
      dateOfBirth,
      gender,
      address,
      emergencyContactName,
      emergencyContactPhone,
      medicalHistory,
      allergies,
      currentMedications,
      medicalAlerts,
      dentalHistory,
      notes,
      allowDuplicatePhone,
    } = body;

    if (!fullName?.trim() || !phone?.trim()) {
      return NextResponse.json(
        { error: "Full name and phone number are required." },
        { status: 400 }
      );
    }

    // Duplicate phone detection
    if (!allowDuplicatePhone) {
      const existing = await prisma.patient.findFirst({
        where: { phone: phone.trim() },
        select: { id: true, patientCode: true, fullName: true },
      });
      if (existing) {
        return NextResponse.json(
          {
            error: `Possible duplicate patient found: ${existing.fullName} (${existing.patientCode}) already uses this phone number.`,
            duplicate: existing,
          },
          { status: 409 }
        );
      }
    }

    const count = await prisma.patient.count();
    const patientCode = `FEN-${1001 + count}`;

    const patient = await prisma.patient.create({
      data: {
        patientCode,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email?.trim() || null,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        address: address?.trim() || null,
        emergencyContactName: emergencyContactName?.trim() || null,
        emergencyContactPhone: emergencyContactPhone?.trim() || null,
        medicalHistory: medicalHistory?.trim() || null,
        allergies: allergies?.trim() || null,
        currentMedications: currentMedications?.trim() || null,
        medicalAlerts: medicalAlerts?.trim() || null,
        dentalHistory: dentalHistory?.trim() || null,
        notes: notes?.trim() || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "PATIENT_CREATE",
      entityType: "Patient",
      entityId: patient.id,
      details: { patientCode: patient.patientCode },
    });

    return NextResponse.json({ patient }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to register patient" }, { status: 500 });
  }
}

