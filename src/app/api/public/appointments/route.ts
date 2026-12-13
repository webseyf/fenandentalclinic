import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SERVICES_DATA } from "@/lib/clinic-data";
import { getClientIp, recordAuditEvent } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const ref = searchParams.get("ref")?.trim().toUpperCase();
    const phone = searchParams.get("phone")?.trim();

    if (!ref || !phone) {
      return NextResponse.json(
        { error: "Booking reference and phone number are required." },
        { status: 400 }
      );
    }

    const appt = await prisma.appointment.findUnique({
      where: { bookingRef: ref },
      select: {
        bookingRef: true,
        serviceName: true,
        scheduledStart: true,
        scheduledEnd: true,
        status: true,
        guestPhone: true,
        patient: { select: { phone: true } },
        dentist: { select: { fullName: true } },
      },
    });

    if (!appt) {
      return NextResponse.json({ error: "No booking found with that reference." }, { status: 404 });
    }

    const normalize = (p: string) => p.replace(/\D/g, "").slice(-9);
    const matchPhone =
      (appt.guestPhone && normalize(appt.guestPhone) === normalize(phone)) ||
      (appt.patient?.phone && normalize(appt.patient.phone) === normalize(phone));

    if (!matchPhone) {
      return NextResponse.json({ error: "Phone number does not match booking reference." }, { status: 404 });
    }

    return NextResponse.json({
      booking: {
        bookingRef: appt.bookingRef,
        serviceName: appt.serviceName,
        scheduledStart: appt.scheduledStart,
        scheduledEnd: appt.scheduledEnd,
        status: appt.status,
        dentistName: appt.dentist?.fullName || "Assigned at clinic",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to check booking status." }, { status: 500 });
  }
}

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

    const settings = await prisma.clinicSetting.findUnique({ where: { id: "default" } });
    if (settings && !settings.onlineBookingEnabled) {
      return NextResponse.json(
        { error: "Online appointment booking is temporarily disabled. Please call the clinic." },
        { status: 403 }
      );
    }

    // Look up service from live DB catalog first, fallback to static slug
    const dbService = await prisma.serviceCatalog.findUnique({
      where: { slug: serviceSlug },
    });
    const staticSvc = SERVICES_DATA.find((s) => s.slug === serviceSlug);
    if ((!dbService || !dbService.isActive || dbService.isArchived) && !staticSvc) {
      return NextResponse.json({ error: "Selected dental service is not available." }, { status: 400 });
    }

    const serviceName = dbService?.nameEn || staticSvc!.title.en;
    const durationMin = dbService?.defaultDurationMin ?? settings?.defaultSlotMinutes ?? 30;

    const start = new Date(`${preferredDate}T${preferredTime}:00`);
    if (Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: "Invalid preferred date or time." }, { status: 400 });
    }
    const now = new Date();
    if (start <= now) {
      return NextResponse.json(
        { error: "Please choose a future date and time." },
        { status: 400 }
      );
    }

    const maxDays = settings?.bookingWindowDays ?? 30;
    if ((start.getTime() - now.getTime()) / 86400000 > maxDays + 1) {
      return NextResponse.json(
        { error: `Bookings can be scheduled up to ${maxDays} days ahead.` },
        { status: 400 }
      );
    }

    // Validate working hours
    if (settings?.workingHoursJson) {
      try {
        const dayKeys = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
        const hoursMap = JSON.parse(settings.workingHoursJson) as Record<
          string,
          { open: string; close: string; closed: boolean }
        >;
        const dayCfg = hoursMap[dayKeys[start.getDay()]];
        if (dayCfg?.closed) {
          return NextResponse.json(
            { error: "The clinic is closed on the selected day. Please select another date." },
            { status: 400 }
          );
        }
        if (dayCfg && (preferredTime < dayCfg.open || preferredTime >= dayCfg.close)) {
          return NextResponse.json(
            { error: `Selected time is outside working hours (${dayCfg.open} – ${dayCfg.close}).` },
            { status: 400 }
          );
        }
      } catch {
        // ignore parse error
      }
    }

    const end = new Date(start.getTime() + durationMin * 60000);

    // Validate selected dentist if provided (never trust arbitrary strings like "founder"!)
    let validDentistId: string | null = null;
    if (dentistId && dentistId.trim()) {
      const doc = await prisma.user.findFirst({
        where: {
          id: dentistId.trim(),
          isActive: true,
          isAvailableOnline: true,
          OR: [{ isDentist: true }, { role: "DENTIST" }],
        },
        select: { id: true },
      });
      if (!doc) {
        return NextResponse.json(
          { error: "Selected dentist is unavailable for online booking." },
          { status: 400 }
        );
      }
      validDentistId = doc.id;
    }

    const cleanPhone = phone.trim();
    const bookingRef = `BK-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const initialStatus = settings?.autoConfirmOnlineBookings ? "CONFIRMED" : "PENDING_REQUEST";

    const created = await prisma.$transaction(async (tx) => {
      // Prevent duplicate submission for same phone & overlapping time
      const dupBooking = await tx.appointment.findFirst({
        where: {
          guestPhone: cleanPhone,
          status: { notIn: ["CANCELLED", "NO_SHOW"] },
          scheduledStart: { lt: end },
          scheduledEnd: { gt: start },
        },
      });
      if (dupBooking) {
        throw new Error("DUPLICATE_BOOKING");
      }

      if (validDentistId) {
        const dentistConflict = await tx.appointment.findFirst({
          where: {
            dentistId: validDentistId,
            status: { notIn: ["CANCELLED", "NO_SHOW"] },
            scheduledStart: { lt: end },
            scheduledEnd: { gt: start },
          },
        });
        if (dentistConflict) {
          throw new Error("SLOT_TAKEN");
        }
      }

      return tx.appointment.create({
        data: {
          bookingRef,
          guestName: fullName.trim(),
          guestPhone: cleanPhone,
          guestEmail: email?.trim() || null,
          dentistId: validDentistId,
          serviceId: dbService?.id || null,
          serviceSlug,
          serviceName,
          appointmentType: "CONSULTATION",
          scheduledStart: start,
          scheduledEnd: end,
          status: initialStatus,
          source: "PUBLIC_WEB",
          notes: message?.trim() || null,
        },
      });
    });

    await recordAuditEvent({
      actorRole: "PUBLIC_WEB",
      action: "PUBLIC_APPOINTMENT_REQUEST",
      entityType: "Appointment",
      entityId: created.id,
      ipAddress: getClientIp(req),
      details: { bookingRef, serviceSlug, scheduledStart: start.toISOString() },
    });

    return NextResponse.json(
      {
        id: created.id,
        bookingRef: created.bookingRef,
        status: created.status,
        scheduledStart: created.scheduledStart,
        serviceName: created.serviceName,
        message:
          initialStatus === "CONFIRMED"
            ? "Your appointment has been confirmed."
            : "Appointment request submitted and awaiting clinic confirmation.",
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "DUPLICATE_BOOKING") {
      return NextResponse.json(
        { error: "You already have a booking request for this date and time." },
        { status: 409 }
      );
    }
    if (msg === "SLOT_TAKEN") {
      return NextResponse.json(
        { error: "This time slot was just reserved. Please select another available slot." },
        { status: 409 }
      );
    }
    console.error("Public booking error:", err);
    return NextResponse.json(
      { error: "Unable to submit appointment request right now." },
      { status: 500 }
    );
  }
}
