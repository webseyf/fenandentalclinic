import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await requirePermission("clinical:write");
    const body = await req.json();
    const {
      patientId,
      fdiNumber,
      dentitionType,
      surfaces,
      category,
      condition,
      procedureName,
      notes,
    } = body;

    if (!patientId || !fdiNumber || !category || !condition) {
      return NextResponse.json(
        { error: "patientId, fdiNumber, category, and condition are required." },
        { status: 400 }
      );
    }

    if (!["EXISTING", "PROPOSED", "COMPLETED"].includes(category)) {
      return NextResponse.json(
        { error: "category must be EXISTING, PROPOSED, or COMPLETED." },
        { status: 400 }
      );
    }

    const record = await prisma.toothRecord.create({
      data: {
        patientId,
        fdiNumber: Number(fdiNumber),
        dentitionType: dentitionType || "PERMANENT",
        surfaces: surfaces || null,
        category,
        condition,
        procedureName: procedureName || null,
        notes: notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "ODONTOGRAM_RECORD",
      entityType: "ToothRecord",
      entityId: record.id,
      details: { patientId, fdiNumber, category, condition },
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to save tooth record" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requirePermission("clinical:write");
    const body = await req.json();
    const { id, category, notes } = body;

    const record = await prisma.toothRecord.update({
      where: { id },
      data: {
        category: category || undefined,
        notes: notes !== undefined ? notes : undefined,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "ODONTOGRAM_UPDATE",
      entityType: "ToothRecord",
      entityId: record.id,
      details: { category },
    });

    return NextResponse.json({ record });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update tooth record" }, { status: 500 });
  }
}

