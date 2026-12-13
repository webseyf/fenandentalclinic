import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma, checkDatabaseHealth } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  requirePermission,
} from "@/lib/auth";
import { toDecimal, toEtbNumber } from "@/lib/decimal";

const ASSETS_DIR = path.join(process.cwd(), "storage", "clinic-assets");

async function readRecentErrorLogs(): Promise<string[]> {
  try {
    const logFile = path.join(process.cwd(), "storage", "logs", "server-errors.log");
    const content = await fs.readFile(logFile, "utf8");
    const lines = content.trim().split(/\r?\n/).filter(Boolean);
    return lines.slice(-30).reverse();
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    await requirePermission("settings:manage");
    const [settings, chairs, auditEvents, financialAuditLogs, dbHealth, errorLogs] =
      await Promise.all([
        prisma.clinicSetting.findUnique({ where: { id: "default" } }),
        prisma.chair.findMany({ orderBy: { name: "asc" } }),
        prisma.auditEvent.findMany({
          include: { actor: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
          take: 60,
        }),
        prisma.financialAuditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 40,
        }),
        checkDatabaseHealth(),
        readRecentErrorLogs(),
      ]);

    const mem = process.memoryUsage();
    const systemInfo = {
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSec: Math.round(process.uptime()),
      env: process.env.NODE_ENV || "development",
      dbHealth,
      memoryMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      },
      errorLogs,
    };

    return NextResponse.json({
      settings: settings
        ? {
            ...settings,
            taxRatePercent: toEtbNumber(settings.taxRatePercent),
            maxStaffDiscountPercent: toEtbNumber(settings.maxStaffDiscountPercent),
          }
        : null,
      chairs,
      auditEvents,
      financialAuditLogs: financialAuditLogs.map((l) => ({
        ...l,
        amountEtb: l.amountEtb !== null ? toEtbNumber(l.amountEtb) : null,
      })),
      systemInfo,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("settings:manage");
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("logo");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Logo file is required." }, { status: 400 });
      }
      const allowed: Record<string, string> = {
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "image/webp": ".webp",
      };
      if (!allowed[file.type]) {
        return NextResponse.json(
          { error: "Logo must be PNG, JPEG, or WebP." },
          { status: 400 }
        );
      }
      if (file.size > 3 * 1024 * 1024) {
        return NextResponse.json({ error: "Logo max size is 3 MB." }, { status: 400 });
      }
      await fs.mkdir(ASSETS_DIR, { recursive: true });
      const filename = `clinic-logo-${crypto.randomUUID().slice(0, 8)}${allowed[file.type]}`;
      await fs.writeFile(path.join(ASSETS_DIR, filename), Buffer.from(await file.arrayBuffer()));
      const logoUrl = `/api/public/clinic-logo?f=${encodeURIComponent(filename)}`;
      await prisma.clinicSetting.update({
        where: { id: "default" },
        data: { logoUrl },
      });
      await recordAuditEvent({
        actorId: actor.id,
        actorRole: actor.role,
        action: "CLINIC_LOGO_UPDATE",
        entityType: "ClinicSetting",
        entityId: "default",
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ logoUrl }, { status: 201 });
    }

    const body = await req.json();
    if (body.kind === "chair") {
      if (!body.name?.trim() || !body.room?.trim()) {
        return NextResponse.json({ error: "Chair name and room are required." }, { status: 400 });
      }
      const chair = await prisma.chair.create({
        data: {
          name: body.name.trim(),
          room: body.room.trim(),
          notes: body.notes?.trim() || null,
          isActive: true,
        },
      });
      await recordAuditEvent({
        actorId: actor.id,
        actorRole: actor.role,
        action: "CHAIR_CREATE",
        entityType: "Chair",
        entityId: chair.id,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ chair }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to save asset or chair" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("settings:manage");
    const body = await req.json();

    if (body.kind === "chair" && body.id) {
      const chair = await prisma.chair.update({
        where: { id: body.id },
        data: {
          name: body.name?.trim() || undefined,
          room: body.room?.trim() || undefined,
          notes: body.notes !== undefined ? body.notes?.trim() || null : undefined,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      await recordAuditEvent({
        actorId: actor.id,
        actorRole: actor.role,
        action: "CHAIR_UPDATE",
        entityType: "Chair",
        entityId: chair.id,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ chair });
    }

    const taxRate =
      body.taxRatePercent !== undefined ? toDecimal(body.taxRatePercent) : undefined;
    const maxDiscount =
      body.maxStaffDiscountPercent !== undefined
        ? toDecimal(body.maxStaffDiscountPercent)
        : undefined;

    if (taxRate && (taxRate.lt(0) || taxRate.gt(100))) {
      return NextResponse.json({ error: "Tax rate must be between 0 and 100%." }, { status: 400 });
    }
    if (maxDiscount && (maxDiscount.lt(0) || maxDiscount.gt(100))) {
      return NextResponse.json(
        { error: "Max discount percent must be between 0 and 100%." },
        { status: 400 }
      );
    }

    const settings = await prisma.clinicSetting.update({
      where: { id: "default" },
      data: {
        clinicName: body.clinicName?.trim() || undefined,
        tagline: body.tagline?.trim() || undefined,
        phone: body.phone?.trim() || undefined,
        email: body.email?.trim() || undefined,
        websiteUrl: body.websiteUrl?.trim() || undefined,
        address: body.address?.trim() || undefined,
        workingHours: body.workingHours?.trim() || undefined,
        workingHoursJson:
          body.workingHoursJson !== undefined ? body.workingHoursJson : undefined,
        currency: body.currency?.trim() || undefined,
        timezone: body.timezone?.trim() || undefined,
        defaultSlotMinutes:
          body.defaultSlotMinutes !== undefined
            ? Math.max(10, Math.trunc(Number(body.defaultSlotMinutes)))
            : undefined,
        bookingWindowDays:
          body.bookingWindowDays !== undefined
            ? Math.max(1, Math.trunc(Number(body.bookingWindowDays)))
            : undefined,
        autoConfirmOnlineBookings:
          body.autoConfirmOnlineBookings !== undefined
            ? Boolean(body.autoConfirmOnlineBookings)
            : undefined,
        allowSameDayBooking:
          body.allowSameDayBooking !== undefined ? Boolean(body.allowSameDayBooking) : undefined,
        cancellationNoticeHours:
          body.cancellationNoticeHours !== undefined
            ? Math.max(0, Math.trunc(Number(body.cancellationNoticeHours)))
            : undefined,
        paymentMethods: body.paymentMethods?.trim() || undefined,
        invoicePrefix: body.invoicePrefix?.trim() || undefined,
        receiptPrefix: body.receiptPrefix?.trim() || undefined,
        taxRatePercent: taxRate,
        taxLabel: body.taxLabel !== undefined ? body.taxLabel?.trim() || null : undefined,
        receiptFooterText:
          body.receiptFooterText !== undefined ? body.receiptFooterText?.trim() || null : undefined,
        maxStaffDiscountPercent: maxDiscount,
        requireApprovalForRefunds:
          body.requireApprovalForRefunds !== undefined
            ? Boolean(body.requireApprovalForRefunds)
            : undefined,
        requireApprovalForExpenses:
          body.requireApprovalForExpenses !== undefined
            ? Boolean(body.requireApprovalForExpenses)
            : undefined,
        minPasswordLength:
          body.minPasswordLength !== undefined
            ? Math.max(8, Math.min(32, Math.trunc(Number(body.minPasswordLength))))
            : undefined,
        sessionTimeoutHours:
          body.sessionTimeoutHours !== undefined
            ? Math.max(1, Math.min(72, Math.trunc(Number(body.sessionTimeoutHours))))
            : undefined,
        maxLoginAttempts:
          body.maxLoginAttempts !== undefined
            ? Math.max(3, Math.min(20, Math.trunc(Number(body.maxLoginAttempts))))
            : undefined,
        notifyOnOnlineBooking:
          body.notifyOnOnlineBooking !== undefined ? Boolean(body.notifyOnOnlineBooking) : undefined,
        notifyOnFeedback:
          body.notifyOnFeedback !== undefined ? Boolean(body.notifyOnFeedback) : undefined,
        notifyOnLowStock:
          body.notifyOnLowStock !== undefined ? Boolean(body.notifyOnLowStock) : undefined,
        notifyOnDelayedLab:
          body.notifyOnDelayedLab !== undefined ? Boolean(body.notifyOnDelayedLab) : undefined,
        reminderLeadHours:
          body.reminderLeadHours !== undefined
            ? Math.max(1, Math.trunc(Number(body.reminderLeadHours)))
            : undefined,
        onlineBookingEnabled:
          body.onlineBookingEnabled !== undefined ? Boolean(body.onlineBookingEnabled) : undefined,
        feedbackEnabled:
          body.feedbackEnabled !== undefined ? Boolean(body.feedbackEnabled) : undefined,
        showTestimonialsOnHome:
          body.showTestimonialsOnHome !== undefined ? Boolean(body.showTestimonialsOnHome) : undefined,
        publicAnnouncement:
          body.publicAnnouncement !== undefined ? body.publicAnnouncement?.trim() || null : undefined,
      },
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "CLINIC_SETTINGS_UPDATE",
      entityType: "ClinicSetting",
      entityId: "default",
      ipAddress: getClientIp(req),
      details: { section: body.section || "general" },
    });

    return NextResponse.json({
      settings: {
        ...settings,
        taxRatePercent: toEtbNumber(settings.taxRatePercent),
        maxStaffDiscountPercent: toEtbNumber(settings.maxStaffDiscountPercent),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_DECIMAL") return NextResponse.json({ error: "Invalid numeric value." }, { status: 400 });
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
