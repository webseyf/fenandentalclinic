import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("lab:manage");
    const [cases, patients, dentists] = await Promise.all([
      prisma.labCase.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true } },
          dentist: { select: { id: true, fullName: true } },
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
    return NextResponse.json({ cases, patients, dentists });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load lab cases" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requirePermission("lab:manage");
    const body = await req.json();

    const labCase = await prisma.labCase.create({
      data: {
        patientId: body.patientId,
        dentistId: body.dentistId || user.id,
        procedure: body.procedure,
        laboratoryName: body.laboratoryName,
        submissionDate: body.submissionDate || new Date().toISOString().slice(0, 10),
        expectedDelivery: body.expectedDelivery || null,
        status: "ORDERED",
        costEtb: Number(body.costEtb) || 0,
        notes: body.notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "LAB_CASE_CREATE",
      entityType: "LabCase",
      entityId: labCase.id,
    });

    return NextResponse.json({ labCase }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to create lab case" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requirePermission("lab:manage");
    const body = await req.json();

    const labCase = await prisma.labCase.update({
      where: { id: body.id },
      data: { status: body.status },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "LAB_CASE_STATUS",
      entityType: "LabCase",
      entityId: labCase.id,
      details: { status: body.status },
    });

    return NextResponse.json({ labCase });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update lab case" }, { status: 500 });
  }
}

