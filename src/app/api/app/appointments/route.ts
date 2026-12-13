import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("appointments:view");
    const [appointments, dentists, chairs, services, patients] = await Promise.all([
      prisma.appointment.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
          dentist: { select: { id: true, fullName: true } },
          chair: true,
        },
        orderBy: { scheduledStart: "asc" },
      }),
      prisma.user.findMany({
        where: { isActive: true, OR: [{ isDentist: true }, { role: "DENTIST" }] },
        select: { id: true, fullName: true, specialty: true },
        orderBy: { fullName: "asc" },
      }),
      prisma.chair.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
      prisma.serviceCatalog.findMany({
        where: { isActive: true, isArchived: false },
        orderBy: { nameEn: "asc" },
      }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true, phone: true },
        orderBy: { fullName: "asc" },
      }),
    ]);
    return NextResponse.json({ appointments, dentists, chairs, services, patients });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load appointments" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requirePermission("appointments:write");
    const body = await req.json();
    const {
      patientId,
      guestName,
      guestPhone,
      dentistId,
      chairId,
      serviceSlug,
      serviceName,
      appointmentType,
      scheduledStart,
      durationMin,
      status,
      isWalkIn,
      notes,
    } = body;

    if (!scheduledStart || !serviceName) {
      return NextResponse.json(
        { error: "Start time and service are required." },
        { status: 400 }
      );
    }

    const start = new Date(scheduledStart);
    const end = new Date(start.getTime() + (Number(durationMin) || 30) * 60000);

    // Conflict prevention for same dentist or same chair
    if (dentistId) {
      const dentistConflict = await prisma.appointment.findFirst({
        where: {
          dentistId,
          status: { notIn: ["CANCELLED", "NO_SHOW"] },
          scheduledStart: { lt: end },
          scheduledEnd: { gt: start },
        },
      });
      if (dentistConflict) {
        return NextResponse.json(
          { error: "Conflict: Selected dentist already has an overlapping appointment." },
          { status: 409 }
        );
      }
    }

    if (chairId) {
      const chairConflict = await prisma.appointment.findFirst({
        where: {
          chairId,
          status: { notIn: ["CANCELLED", "NO_SHOW"] },
          scheduledStart: { lt: end },
          scheduledEnd: { gt: start },
        },
      });
      if (chairConflict) {
        return NextResponse.json(
          { error: "Conflict: Selected treatment chair is already booked for this time slot." },
          { status: 409 }
        );
      }
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId: patientId || null,
        guestName: guestName || null,
        guestPhone: guestPhone || null,
        dentistId: dentistId || null,
        chairId: chairId || null,
        serviceSlug: serviceSlug || "general",
        serviceName,
        appointmentType: appointmentType || "CONSULTATION",
        scheduledStart: start,
        scheduledEnd: end,
        status: status || "CONFIRMED",
        isWalkIn: Boolean(isWalkIn),
        source: "RECEPTION",
        notes: notes || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "APPOINTMENT_CREATE",
      entityType: "Appointment",
      entityId: appointment.id,
      details: { scheduledStart: start.toISOString(), status: appointment.status },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to schedule appointment" }, { status: 500 });
  }
}

