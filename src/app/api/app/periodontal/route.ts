import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await requirePermission("clinical:write");
    const body = await req.json();

    const entry = await prisma.periodontalEntry.create({
      data: {
        patientId: body.patientId,
        fdiNumber: Number(body.fdiNumber),
        probingDepths: body.probingDepths || "2,2,2 / 2,2,2",
        gingivalMargin: body.gingivalMargin || "0",
        bleedingOnProbing: Boolean(body.bleedingOnProbing),
        mobility: Number(body.mobility) || 0,
        furcation: body.furcation || "None",
        cal: body.cal || null,
        notes: body.notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "PERIODONTAL_RECORD",
      entityType: "PeriodontalEntry",
      entityId: entry.id,
      details: { patientId: body.patientId, fdiNumber: entry.fdiNumber },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to save periodontal entry" }, { status: 500 });
  }
}

