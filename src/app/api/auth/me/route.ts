import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, getSessionUser, recordAuditEvent } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const full = await prisma.user.findUnique({
    where: { id: user.id },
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
      isDentist: true,
      isActive: true,
      mustChangePassword: true,
      passwordChangedAt: true,
      lastLoginAt: true,
    },
  });
  return NextResponse.json({ user: full, permissions: user.permissions });
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        fullName: body.fullName?.trim() || undefined,
        phone: body.phone !== undefined ? body.phone?.trim() || null : undefined,
        bio: body.bio !== undefined ? body.bio?.trim() || null : undefined,
        qualifications:
          body.qualifications !== undefined ? body.qualifications?.trim() || null : undefined,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        specialty: true,
        bio: true,
      },
    });
    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "PROFILE_UPDATE",
      entityType: "User",
      entityId: user.id,
    });
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
