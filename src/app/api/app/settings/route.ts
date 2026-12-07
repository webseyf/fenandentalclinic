import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("settings:manage");
    const [settings, services, chairs, auditEvents] = await Promise.all([
      prisma.clinicSetting.findUnique({ where: { id: "default" } }),
      prisma.serviceCatalog.findMany({ orderBy: { nameEn: "asc" } }),
      prisma.chair.findMany({ orderBy: { name: "asc" } }),
      prisma.auditEvent.findMany({
        include: { actor: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);
    return NextResponse.json({ settings, services, chairs, auditEvents });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requirePermission("settings:manage");
    const body = await req.json();

    if (body.serviceId) {
      const svc = await prisma.serviceCatalog.update({
        where: { id: body.serviceId },
        data: {
          defaultPriceEtb: Number(body.defaultPriceEtb),
          defaultDurationMin: Number(body.defaultDurationMin) || 30,
        },
      });
      await recordAuditEvent({
        actorId: actor.id,
        actorRole: actor.role,
        action: "CATALOG_PRICE_UPDATE",
        entityType: "ServiceCatalog",
        entityId: svc.id,
        details: { defaultPriceEtb: svc.defaultPriceEtb },
      });
      return NextResponse.json({ service: svc });
    }

    const settings = await prisma.clinicSetting.update({
      where: { id: "default" },
      data: {
        clinicName: body.clinicName,
        phone: body.phone,
        email: body.email,
        address: body.address,
        workingHours: body.workingHours,
        defaultSlotMinutes: Number(body.defaultSlotMinutes) || 30,
        paymentMethods: body.paymentMethods,
      },
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "CLINIC_SETTINGS_UPDATE",
      entityType: "ClinicSetting",
      entityId: "default",
    });

    return NextResponse.json({ settings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

