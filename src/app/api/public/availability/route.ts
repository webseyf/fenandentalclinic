import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

const DAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get("date");
    const serviceSlug = searchParams.get("serviceSlug");
    const dentistId = searchParams.get("dentistId");

    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json({ error: "Valid YYYY-MM-DD date required." }, { status: 400 });
    }

    const [settings, service, dentist] = await Promise.all([
      prisma.clinicSetting.findUnique({ where: { id: "default" } }),
      serviceSlug
        ? prisma.serviceCatalog.findUnique({
            where: { slug: serviceSlug },
            select: { defaultDurationMin: true },
          })
        : null,
      dentistId
        ? prisma.user.findUnique({
            where: { id: dentistId },
            select: { id: true, isActive: true, workingHoursJson: true },
          })
        : null,
    ]);

    if (settings && !settings.onlineBookingEnabled) {
      return NextResponse.json({ closed: true, reason: "Online booking is currently disabled.", slots: [] });
    }

    const now = new Date();
    const targetDayStart = new Date(`${dateStr}T00:00:00`);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (Number.isNaN(targetDayStart.getTime()) || targetDayStart < todayStart) {
      return NextResponse.json({ closed: true, reason: "Past dates cannot be booked.", slots: [] });
    }

    const maxDays = settings?.bookingWindowDays ?? 30;
    const diffDays = Math.ceil((targetDayStart.getTime() - todayStart.getTime()) / 86400000);
    if (diffDays > maxDays) {
      return NextResponse.json({
        closed: true,
        reason: `Bookings can be requested up to ${maxDays} days in advance.`,
        slots: [],
      });
    }

    if (diffDays === 0 && settings && !settings.allowSameDayBooking) {
      return NextResponse.json({
        closed: true,
        reason: "Same-day online requests are disabled. Please call reception.",
        slots: [],
      });
    }

    const dayKey = DAY_KEYS[targetDayStart.getDay()];
    let dayHours: DayHours =
      dayKey === "sunday"
        ? { open: "09:00", close: "13:00", closed: true }
        : { open: "08:30", close: "18:00", closed: false };

    const hoursSource = dentist?.workingHoursJson || settings?.workingHoursJson;
    if (hoursSource) {
      try {
        const parsed = JSON.parse(hoursSource) as Record<string, DayHours>;
        if (parsed[dayKey]) dayHours = parsed[dayKey];
      } catch {
        // use default
      }
    }

    if (dayHours.closed) {
      return NextResponse.json({
        closed: true,
        reason: "Clinic is closed on this day.",
        slots: [],
      });
    }

    const durationMin = service?.defaultDurationMin ?? settings?.defaultSlotMinutes ?? 30;
    const stepMin = Math.max(15, settings?.defaultSlotMinutes ?? 30);
    const openMin = parseTimeToMinutes(dayHours.open);
    const closeMin = parseTimeToMinutes(dayHours.close);

    const dayEnd = new Date(`${dateStr}T23:59:59`);
    const existingAppointments = await prisma.appointment.findMany({
      where: {
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
        scheduledStart: { lt: dayEnd },
        scheduledEnd: { gt: targetDayStart },
        ...(dentistId ? { dentistId } : {}),
      },
      select: { scheduledStart: true, scheduledEnd: true, dentistId: true },
    });

    const activeDentistsCount = dentistId
      ? 1
      : Math.max(
          1,
          await prisma.user.count({
            where: { isActive: true, OR: [{ isDentist: true }, { role: "DENTIST" }] },
          })
        );

    const slots: { time: string; available: boolean }[] = [];
    for (let m = openMin; m + durationMin <= closeMin; m += stepMin) {
      const slotTime = formatMinutes(m);
      const slotStart = new Date(`${dateStr}T${slotTime}:00`);
      const slotEnd = new Date(slotStart.getTime() + durationMin * 60000);

      if (slotStart.getTime() <= now.getTime() + 30 * 60000) {
        slots.push({ time: slotTime, available: false });
        continue;
      }

      const overlapping = existingAppointments.filter(
        (a) => a.scheduledStart < slotEnd && a.scheduledEnd > slotStart
      );

      const available = dentistId
        ? overlapping.length === 0
        : overlapping.length < activeDentistsCount;

      slots.push({ time: slotTime, available });
    }

    return NextResponse.json({ closed: false, durationMin, slots });
  } catch (err) {
    console.error("Availability error:", err);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}

