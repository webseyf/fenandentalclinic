import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  invalidateRolePermissionCache,
  recordAuditEvent,
  requirePermission,
} from "@/lib/auth";
import {
  ALL_PERMISSIONS,
  ALL_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  type Permission,
} from "@/lib/permissions";

const VALID_PERM_SET = new Set<string>(ALL_PERMISSIONS.map((p) => p.key));

export async function GET() {
  try {
    await requirePermission("staff:manage");
    const configs = await prisma.rolePermissionConfig.findMany();
    const map: Record<string, Permission[]> = { ...DEFAULT_ROLE_PERMISSIONS };
    for (const c of configs) {
      try {
        const parsed = JSON.parse(c.permissionsJson);
        if (Array.isArray(parsed)) {
          map[c.role] = parsed;
        }
      } catch {
        // fallback to default
      }
    }
    return NextResponse.json({
      roles: ALL_ROLES,
      allPermissions: ALL_PERMISSIONS,
      rolePermissions: map,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load role permissions" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const actor = await requirePermission("staff:manage");
    const body = (await req.json()) as { role?: string; permissions?: string[] };

    if (!body.role || !Array.isArray(body.permissions)) {
      return NextResponse.json(
        { error: "Role and permissions array are required." },
        { status: 400 }
      );
    }

    if (body.role === "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "SUPER_ADMIN retains full system permissions and cannot be restricted." },
        { status: 400 }
      );
    }

    if (!ALL_ROLES.some((r) => r.value === body.role)) {
      return NextResponse.json({ error: "Unknown role." }, { status: 400 });
    }

    const sanitized = body.permissions.filter((p) => VALID_PERM_SET.has(p));

    await prisma.rolePermissionConfig.upsert({
      where: { role: body.role as UserRole },
      update: { permissionsJson: JSON.stringify(sanitized) },
      create: {
        role: body.role as UserRole,
        permissionsJson: JSON.stringify(sanitized),
      },
    });

    invalidateRolePermissionCache();

    await recordAuditEvent({
      actorId: actor.id,
      actorRole: actor.role,
      action: "ROLE_PERMISSIONS_UPDATE",
      entityType: "RolePermissionConfig",
      entityId: body.role,
      ipAddress: getClientIp(req),
      details: { permissionCount: sanitized.length },
    });

    return NextResponse.json({ role: body.role, permissions: sanitized });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update role permissions" }, { status: 500 });
  }
}

