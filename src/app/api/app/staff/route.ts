import { NextResponse } from "next/server";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  hashPassword,
  recordAuditEvent,
  requirePermission,
  validatePasswordStrength,
} from "@/lib/auth";
import { ALL_ROLES } from "@/lib/permissions";

const VALID_ROLES = new Set<string>(ALL_ROLES.map((r) => r.value));

export async function GET() {
  try {
    await requirePermission("staff:manage");
    const [staff, services, loginHistories] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          staffCategory: true,
          title: true,
          specialty: true,
          qualifications: true,
          licenseNo: true,
          bio: true,
          profilePhotoUrl: true,
          workingHoursJson: true,
          isDentist: true,
          isAvailableOnline: true,
          isActive: true,
          mustChangePassword: true,
          lastLoginAt: true,
          passwordChangedAt: true,
          createdAt: true,
          serviceAssignments: { select: { serviceId: true } },
        },
        orderBy: { fullName: "asc" },
      }),
      prisma.serviceCatalog.findMany({
        where: { isArchived: false },
        select: { id: true, nameEn: true, category: true },
        orderBy: { nameEn: "asc" },
      }),
      prisma.loginHistory.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
        include: { user: { select: { fullName: true, role: true } } },
      }),
    ]);
    return NextResponse.json({ staff, services, loginHistories });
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

    if (!body.email?.trim() || !body.fullName?.trim() || !body.role || !body.password) {
      return NextResponse.json(
        { error: "Full name, email, role, and initial password are required." },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.has(body.role)) {
      return NextResponse.json({ error: "Invalid user role selected." }, { status: 400 });
    }

    const securitySettings = await prisma.clinicSetting
      .findUnique({ where: { id: "default" }, select: { minPasswordLength: true } })
      .catch(() => null);
    const pwError = validatePasswordStrength(
      body.password,
      securitySettings?.minPasswordLength ?? 10
    );
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const normalizedEmail = body.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json(
        { error: `A user account with email ${normalizedEmail} already exists.` },
        { status: 409 }
      );
    }

    const isDentist =
      body.isDentist !== undefined ? Boolean(body.isDentist) : body.role === "DENTIST";
    const serviceIds: string[] = Array.isArray(body.assignedServiceIds)
      ? body.assignedServiceIds
      : [];

    const created = await prisma.user.create({
      data: {
        email: normalizedEmail,
        fullName: body.fullName.trim(),
        phone: body.phone?.trim() || null,
        role: body.role as UserRole,
        staffCategory: body.staffCategory?.trim() || null,
        title: body.title?.trim() || null,
        specialty: body.specialty?.trim() || null,
        qualifications: body.qualifications?.trim() || null,
        licenseNo: body.licenseNo?.trim() || null,
        bio: body.bio?.trim() || null,
        profilePhotoUrl: body.profilePhotoUrl?.trim() || null,
        workingHoursJson: body.workingHoursJson || null,
        isDentist,
        isAvailableOnline:
          body.isAvailableOnline !== undefined ? Boolean(body.isAvailableOnline) : isDentist,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        passwordHash: hashPassword(body.password),
        mustChangePassword: true,
        serviceAssignments:
          serviceIds.length > 0
            ? { create: serviceIds.map((serviceId) => ({ serviceId })) }
            : undefined,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        specialty: true,
        isDentist: true,
        isActive: true,
      },
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "STAFF_CREATE",
      entityType: "User",
      entityId: created.id,
      ipAddress: getClientIp(req),
      details: { role: created.role, isDentist: created.isDentist },
    });

    return NextResponse.json({ staff: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "A user with this email address already exists." },
        { status: 409 }
      );
    }
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("Create staff error:", err);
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

    if (!body.id) {
      return NextResponse.json({ error: "User id is required." }, { status: 400 });
    }

    if (
      body.id === actor.id &&
      (body.isActive === false || (body.role && body.role !== actor.role))
    ) {
      return NextResponse.json(
        { error: "You cannot deactivate or demote your own active administrator account." },
        { status: 400 }
      );
    }

    if (body.role && !VALID_ROLES.has(body.role)) {
      return NextResponse.json({ error: "Invalid user role." }, { status: 400 });
    }

    let passwordUpdate: {
      passwordHash?: string;
      mustChangePassword?: boolean;
      passwordChangedAt?: Date;
      tokenVersion?: { increment: number };
    } = {};

    if (body.resetPassword) {
      const securitySettings = await prisma.clinicSetting
        .findUnique({ where: { id: "default" }, select: { minPasswordLength: true } })
        .catch(() => null);
      const pwError = validatePasswordStrength(
        body.resetPassword,
        securitySettings?.minPasswordLength ?? 10
      );
      if (pwError) {
        return NextResponse.json({ error: pwError }, { status: 400 });
      }
      passwordUpdate = {
        passwordHash: hashPassword(body.resetPassword),
        mustChangePassword: true,
        passwordChangedAt: new Date(),
        tokenVersion: { increment: 1 },
      };
    } else if (body.isActive === false) {
      // Immediately revoke active sessions on deactivation
      passwordUpdate = { tokenVersion: { increment: 1 } };
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(body.assignedServiceIds)) {
        await tx.serviceDentist.deleteMany({ where: { dentistId: body.id } });
        if (body.assignedServiceIds.length > 0) {
          await tx.serviceDentist.createMany({
            data: body.assignedServiceIds.map((serviceId: string) => ({
              dentistId: body.id,
              serviceId,
            })),
          });
        }
      }

      return tx.user.update({
        where: { id: body.id },
        data: {
          fullName: body.fullName?.trim() || undefined,
          phone: body.phone !== undefined ? body.phone?.trim() || null : undefined,
          role: body.role ? (body.role as UserRole) : undefined,
          staffCategory:
            body.staffCategory !== undefined ? body.staffCategory?.trim() || null : undefined,
          title: body.title !== undefined ? body.title?.trim() || null : undefined,
          specialty: body.specialty !== undefined ? body.specialty?.trim() || null : undefined,
          qualifications:
            body.qualifications !== undefined ? body.qualifications?.trim() || null : undefined,
          licenseNo: body.licenseNo !== undefined ? body.licenseNo?.trim() || null : undefined,
          bio: body.bio !== undefined ? body.bio?.trim() || null : undefined,
          profilePhotoUrl:
            body.profilePhotoUrl !== undefined ? body.profilePhotoUrl?.trim() || null : undefined,
          workingHoursJson:
            body.workingHoursJson !== undefined ? body.workingHoursJson || null : undefined,
          isDentist: body.isDentist !== undefined ? Boolean(body.isDentist) : undefined,
          isAvailableOnline:
            body.isAvailableOnline !== undefined ? Boolean(body.isAvailableOnline) : undefined,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
          ...passwordUpdate,
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isDentist: true,
          isActive: true,
        },
      });
    });

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: body.resetPassword ? "STAFF_PASSWORD_RESET" : "STAFF_UPDATE",
      entityType: "User",
      entityId: updated.id,
      ipAddress: getClientIp(req),
      details: { role: updated.role, isActive: updated.isActive },
    });

    return NextResponse.json({ staff: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("Update staff error:", err);
    return NextResponse.json({ error: "Failed to update staff member" }, { status: 500 });
  }
}
