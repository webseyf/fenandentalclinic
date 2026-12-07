import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SERVICES_DATA } from "@/lib/clinic-data";
import { recordAuditEvent } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      serviceSlug,
      dentistId,
      preferredDate,
      preferredTime,
      fullName,
      phone,
      email,
      message,
    } = body as {
      serviceSlug?: string;
      dentistId?: string;
      preferredDate?: string;
      preferredTime?: string;
      fullName?: string;
      phone?: string;
      email?: string;
      message?: string;
    };

    if (!fullName?.trim() || !phone?.trim() || !serviceSlug || !preferredDate || !preferredTime) {
      return NextResponse.json(
        { error: "Please fill in your name, phone number, service, preferred date, and time." },
        { status: 400 }
      );
    }

    const svc = SERVICES_DATA.find((s) => s.slug === serviceSlug);
    if (!svc) {
      return NextResponse.json({ error: "Invalid service selected." }, { status: 400 });
    }

    const start = new Date(`${preferredDate}T${preferredTime}:00`);
    if (Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: "Invalid preferred date or time." }, { status: 400 });
    }
    const end = new Date(start.getTime() + 30 * 60000);

    const created = await prisma.appointment.create({
      data: {
        guestName: fullName.trim(),
        guestPhone: phone.trim(),
        guestEmail: email?.trim() || null,
        dentistId: dentistId || null,
        serviceSlug: svc.slug,
        serviceName: svc.title.en,
        appointmentType: "CONSULTATION",
        scheduledStart: start,
        scheduledEnd: end,
        status: "PENDING_REQUEST",
        source: "PUBLIC_WEB",
        notes: message?.trim() || null,
      },
    });

    await recordAuditEvent({
      actorRole: "PUBLIC_WEB",
      action: "PUBLIC_APPOINTMENT_REQUEST",
      entityType: "Appointment",
      entityId: created.id,
      details: { serviceSlug: svc.slug, scheduledStart: start.toISOString() },
    });

    return NextResponse.json(
      {
        id: created.id,
        status: created.status,
        message: "Appointment request submitted and awaiting clinic confirmation.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Public booking error:", err);
    return NextResponse.json(
      { error: "Unable to submit appointment request right now." },
      { status: 500 }
    );
  }
}

