import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  hashPassword,
  recordAuditEvent,
  requirePermission,
  validatePasswordStrength,
} from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("staff:manage");
    const staff = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        specialty: true,
        isActive: true,
        mustChangePassword: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: { fullName: "asc" },
    });
    return NextResponse.json({ staff });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load staff" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("staff:manage");
    const body = await req.json();

    if (!body.email || !body.fullName || !body.role || !body.password) {
      return NextResponse.json(
        { error: "Full name, email, role, and password are required." },
        { status: 400 }
      );
    }

    const pwError = validatePasswordStrength(body.password);
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const created = await prisma.user.create({
      data: {
        email: body.email.trim().toLowerCase(),
        fullName: body.fullName.trim(),
        phone: body.phone || null,
        role: body.role,
        specialty: body.specialty || null,
        passwordHash: hashPassword(body.password),
        mustChangePassword: true,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        specialty: true,
        isActive: true,
      },
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "STAFF_CREATE",
      entityType: "User",
      entityId: created.id,
      details: { role: created.role },
    });

    return NextResponse.json({ staff: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to add staff member" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("staff:manage");
    const body = await req.json();

    if (body.id === actor.id && (body.isActive === false || (body.role && body.role !== actor.role))) {
      return NextResponse.json(
        { error: "You cannot deactivate or demote your own active administrator account." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: body.id },
      data: {
        role: body.role || undefined,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
      },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "STAFF_UPDATE",
      entityType: "User",
      entityId: updated.id,
      details: { role: updated.role, isActive: updated.isActive },
    });

    return NextResponse.json({ staff: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update staff member" }, { status: 500 });
  }
}
