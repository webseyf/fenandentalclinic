import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, recordAuditEvent, requirePermission } from "@/lib/auth";

const VALID_STATUSES = [
  "PENDING_REQUEST",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_CHAIR",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
  "WAITLIST",
];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("appointments:write");
    const { id } = await context.params;
    const body = await req.json();

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid appointment status." }, { status: 400 });
    }

    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    const nextStart = body.scheduledStart
      ? new Date(body.scheduledStart)
      : existing.scheduledStart;
    const nextEnd = body.scheduledEnd
      ? new Date(body.scheduledEnd)
      : existing.scheduledEnd;
    const nextDentist =
      body.dentistId !== undefined ? body.dentistId : existing.dentistId;
    const nextChair = body.chairId !== undefined ? body.chairId : existing.chairId;
    const nextStatus = body.status ?? existing.status;

    if (nextEnd <= nextStart) {
      return NextResponse.json(
        { error: "Appointment end time must be after start time." },
        { status: 400 }
      );
    }

    // Conflict check if active appointment is rescheduled or reassigned
    if (!["CANCELLED", "NO_SHOW"].includes(nextStatus)) {
      if (nextDentist) {
        const dentistConflict = await prisma.appointment.findFirst({
          where: {
            id: { not: id },
            dentistId: nextDentist,
            status: { notIn: ["CANCELLED", "NO_SHOW"] },
            scheduledStart: { lt: nextEnd },
            scheduledEnd: { gt: nextStart },
          },
        });
        if (dentistConflict) {
          return NextResponse.json(
            { error: "Conflict: Selected dentist already has an overlapping appointment." },
            { status: 409 }
          );
        }
      }

      if (nextChair) {
        const chairConflict = await prisma.appointment.findFirst({
          where: {
            id: { not: id },
            chairId: nextChair,
            status: { notIn: ["CANCELLED", "NO_SHOW"] },
            scheduledStart: { lt: nextEnd },
            scheduledEnd: { gt: nextStart },
          },
        });
        if (chairConflict) {
          return NextResponse.json(
            { error: "Conflict: Selected treatment chair is already booked for this slot." },
            { status: 409 }
          );
        }
      }
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        status: nextStatus,
        patientId: body.patientId !== undefined ? body.patientId : undefined,
        dentistId: nextDentist,
        chairId: nextChair,
        scheduledStart: nextStart,
        scheduledEnd: nextEnd,
        notes: body.notes !== undefined ? body.notes : undefined,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "APPOINTMENT_UPDATE",
      entityType: "Appointment",
      entityId: updated.id,
      details: { status: updated.status },
    });

    return NextResponse.json({ appointment: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
}
