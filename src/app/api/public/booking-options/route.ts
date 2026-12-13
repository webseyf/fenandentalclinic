import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toEtbNumber } from "@/lib/decimal";

export async function GET() {
  try {
    const [settings, services, dentists] = await Promise.all([
      prisma.clinicSetting.findUnique({
        where: { id: "default" },
        select: {
          clinicName: true,
          phone: true,
          workingHours: true,
          workingHoursJson: true,
          defaultSlotMinutes: true,
          bookingWindowDays: true,
          allowSameDayBooking: true,
          onlineBookingEnabled: true,
          publicAnnouncement: true,
        },
      }),
      prisma.serviceCatalog.findMany({
        where: { isActive: true, isArchived: false, isAvailableOnline: true },
        include: {
          categoryRel: { select: { nameEn: true } },
          eligibleDentists: { select: { dentistId: true } },
        },
        orderBy: { nameEn: "asc" },
      }),
      prisma.user.findMany({
        where: {
          isActive: true,
          isAvailableOnline: true,
          OR: [{ isDentist: true }, { role: "DENTIST" }],
        },
        select: {
          id: true,
          fullName: true,
          title: true,
          specialty: true,
          bio: true,
          profilePhotoUrl: true,
          serviceAssignments: { select: { serviceId: true } },
        },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return NextResponse.json({
      settings,
      services: services.map((s) => ({
        id: s.id,
        slug: s.slug,
        nameEn: s.nameEn,
        nameAm: s.nameAm,
        nameOm: s.nameOm,
        category: s.categoryRel?.nameEn || s.category,
        descriptionEn: s.descriptionEn,
        defaultPriceEtb: toEtbNumber(s.defaultPriceEtb),
        defaultDurationMin: s.defaultDurationMin,
        eligibleDentistIds: s.eligibleDentists.map((d) => d.dentistId),
      })),
      dentists: dentists.map((d) => ({
        id: d.id,
        fullName: d.fullName,
        title: d.title,
        specialty: d.specialty,
        bio: d.bio,
        serviceIds: d.serviceAssignments.map((sa) => sa.serviceId),
      })),
    });
  } catch (err) {
    console.error("Booking options error:", err);
    return NextResponse.json({ error: "Failed to load booking options" }, { status: 500 });
  }
}

