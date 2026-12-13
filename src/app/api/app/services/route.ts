import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  requirePermission,
} from "@/lib/auth";
import { ZERO_ETB, toDecimal, toEtbNumber } from "@/lib/decimal";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function GET() {
  try {
    await requirePermission("services:manage");
    const [services, categories, dentists] = await Promise.all([
      prisma.serviceCatalog.findMany({
        include: {
          categoryRel: { select: { id: true, nameEn: true, slug: true, parentId: true } },
          eligibleDentists: {
            include: {
              dentist: { select: { id: true, fullName: true, title: true, specialty: true } },
            },
          },
          priceHistory: {
            include: { changedBy: { select: { fullName: true } } },
            orderBy: { changedAt: "desc" },
            take: 15,
          },
        },
        orderBy: [{ isArchived: "asc" }, { nameEn: "asc" }],
      }),
      prisma.serviceCategory.findMany({
        include: { parent: { select: { id: true, nameEn: true } } },
        orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      }),
      prisma.user.findMany({
        where: { isActive: true, OR: [{ isDentist: true }, { role: "DENTIST" }] },
        select: { id: true, fullName: true, specialty: true, title: true },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return NextResponse.json({
      services: services.map((s) => ({
        ...s,
        defaultPriceEtb: toEtbNumber(s.defaultPriceEtb),
        priceHistory: s.priceHistory.map((h) => ({
          ...h,
          previousPriceEtb: toEtbNumber(h.previousPriceEtb),
          newPriceEtb: toEtbNumber(h.newPriceEtb),
        })),
      })),
      categories,
      dentists,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load services" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("services:manage");
    const body = await req.json();

    if (body.kind === "category") {
      if (!body.nameEn?.trim()) {
        return NextResponse.json({ error: "Category name (English) is required." }, { status: 400 });
      }
      const slug = slugify(body.slug || body.nameEn);
      if (!slug) {
        return NextResponse.json({ error: "Invalid category slug." }, { status: 400 });
      }
      const category = await prisma.serviceCategory.create({
        data: {
          slug,
          nameEn: body.nameEn.trim(),
          nameAm: body.nameAm?.trim() || null,
          nameOm: body.nameOm?.trim() || null,
          description: body.description?.trim() || null,
          parentId: body.parentId || null,
          sortOrder: Number(body.sortOrder) || 0,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        },
      });
      await recordAuditEvent({
        actorId: actor.id,
        actorRole: actor.role,
        action: "SERVICE_CATEGORY_CREATE",
        entityType: "ServiceCategory",
        entityId: category.id,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ category }, { status: 201 });
    }

    if (!body.nameEn?.trim()) {
      return NextResponse.json({ error: "Service name (English) is required." }, { status: 400 });
    }
    const price = toDecimal(body.defaultPriceEtb ?? 0);
    if (price.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Service price cannot be negative." }, { status: 400 });
    }
    const duration = Math.max(5, Math.trunc(Number(body.defaultDurationMin) || 30));

    let baseSlug = slugify(body.slug || body.nameEn);
    if (!baseSlug) baseSlug = `service-${Date.now()}`;
    const exists = await prisma.serviceCatalog.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    let categoryLabel = body.category?.trim() || "General";
    if (body.categoryId) {
      const cat = await prisma.serviceCategory.findUnique({ where: { id: body.categoryId } });
      if (cat) categoryLabel = cat.nameEn;
    }

    const dentistIds: string[] = Array.isArray(body.dentistIds) ? body.dentistIds : [];

    const created = await prisma.serviceCatalog.create({
      data: {
        slug,
        nameEn: body.nameEn.trim(),
        nameAm: body.nameAm?.trim() || body.nameEn.trim(),
        nameOm: body.nameOm?.trim() || body.nameEn.trim(),
        category: categoryLabel,
        categoryId: body.categoryId || null,
        descriptionEn: body.descriptionEn?.trim() || null,
        descriptionAm: body.descriptionAm?.trim() || null,
        descriptionOm: body.descriptionOm?.trim() || null,
        defaultPriceEtb: price,
        defaultDurationMin: duration,
        isAvailableOnline: body.isAvailableOnline !== undefined ? Boolean(body.isAvailableOnline) : true,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        eligibleDentists:
          dentistIds.length > 0
            ? { create: dentistIds.map((dentistId) => ({ dentistId })) }
            : undefined,
      },
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "SERVICE_CREATE",
      entityType: "ServiceCatalog",
      entityId: created.id,
      ipAddress: getClientIp(req),
      details: { slug: created.slug, priceEtb: toEtbNumber(created.defaultPriceEtb) },
    });

    return NextResponse.json(
      { service: { ...created, defaultPriceEtb: toEtbNumber(created.defaultPriceEtb) } },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid price value." }, { status: 400 });
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("services:manage");
    const body = await req.json();

    if (body.kind === "category") {
      if (!body.id) {
        return NextResponse.json({ error: "Category id is required." }, { status: 400 });
      }
      const category = await prisma.serviceCategory.update({
        where: { id: body.id },
        data: {
          nameEn: body.nameEn?.trim() || undefined,
          nameAm: body.nameAm !== undefined ? body.nameAm?.trim() || null : undefined,
          nameOm: body.nameOm !== undefined ? body.nameOm?.trim() || null : undefined,
          description: body.description !== undefined ? body.description?.trim() || null : undefined,
          parentId: body.parentId !== undefined ? body.parentId || null : undefined,
          sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      await recordAuditEvent({
        actorId: actor.id,
        actorRole: actor.role,
        action: "SERVICE_CATEGORY_UPDATE",
        entityType: "ServiceCategory",
        entityId: category.id,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ category });
    }

    if (!body.id) {
      return NextResponse.json({ error: "Service id is required." }, { status: 400 });
    }

    const existing = await prisma.serviceCatalog.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    const nextPrice =
      body.defaultPriceEtb !== undefined ? toDecimal(body.defaultPriceEtb) : existing.defaultPriceEtb;
    if (nextPrice.lt(ZERO_ETB)) {
      return NextResponse.json({ error: "Service price cannot be negative." }, { status: 400 });
    }
    const nextDuration =
      body.defaultDurationMin !== undefined
        ? Math.max(5, Math.trunc(Number(body.defaultDurationMin) || 30))
        : existing.defaultDurationMin;

    let categoryLabel = body.category?.trim() || existing.category;
    if (body.categoryId !== undefined && body.categoryId) {
      const cat = await prisma.serviceCategory.findUnique({ where: { id: body.categoryId } });
      if (cat) categoryLabel = cat.nameEn;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (!nextPrice.eq(existing.defaultPriceEtb) || nextDuration !== existing.defaultDurationMin) {
        await tx.servicePriceHistory.create({
          data: {
            serviceId: existing.id,
            previousPriceEtb: existing.defaultPriceEtb,
            newPriceEtb: nextPrice,
            previousDurationMin: existing.defaultDurationMin,
            newDurationMin: nextDuration,
            reason: body.priceChangeReason?.trim() || null,
            changedById: actor.id,
          },
        });
      }

      if (Array.isArray(body.dentistIds)) {
        await tx.serviceDentist.deleteMany({ where: { serviceId: existing.id } });
        if (body.dentistIds.length > 0) {
          await tx.serviceDentist.createMany({
            data: body.dentistIds.map((dentistId: string) => ({
              serviceId: existing.id,
              dentistId,
            })),
          });
        }
      }

      return tx.serviceCatalog.update({
        where: { id: existing.id },
        data: {
          nameEn: body.nameEn?.trim() || undefined,
          nameAm: body.nameAm?.trim() || undefined,
          nameOm: body.nameOm?.trim() || undefined,
          category: categoryLabel,
          categoryId: body.categoryId !== undefined ? body.categoryId || null : undefined,
          descriptionEn:
            body.descriptionEn !== undefined ? body.descriptionEn?.trim() || null : undefined,
          descriptionAm:
            body.descriptionAm !== undefined ? body.descriptionAm?.trim() || null : undefined,
          descriptionOm:
            body.descriptionOm !== undefined ? body.descriptionOm?.trim() || null : undefined,
          defaultPriceEtb: nextPrice,
          defaultDurationMin: nextDuration,
          isAvailableOnline:
            body.isAvailableOnline !== undefined ? Boolean(body.isAvailableOnline) : undefined,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
          isArchived: body.isArchived !== undefined ? Boolean(body.isArchived) : undefined,
        },
      });
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "SERVICE_UPDATE",
      entityType: "ServiceCatalog",
      entityId: updated.id,
      ipAddress: getClientIp(req),
      details: {
        priceChanged: !nextPrice.eq(existing.defaultPriceEtb),
        newPriceEtb: toEtbNumber(updated.defaultPriceEtb),
        isActive: updated.isActive,
        isArchived: updated.isArchived,
      },
    });

    return NextResponse.json({
      service: { ...updated, defaultPriceEtb: toEtbNumber(updated.defaultPriceEtb) },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid price value." }, { status: 400 });
    return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
  }
}

