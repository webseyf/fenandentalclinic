import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  getClientIp,
  getSessionUser,
  hashPassword,
  recordAuditEvent,
  signSessionToken,
  validatePasswordStrength,
  verifyPassword,
  type UserRole,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword, confirmPassword } = (await req.json()) as {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    };

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    const securitySettings = await prisma.clinicSetting
      .findUnique({
        where: { id: "default" },
        select: { minPasswordLength: true, sessionTimeoutHours: true },
      })
      .catch(() => null);

    const minLength = securitySettings?.minPasswordLength ?? 10;
    const sessionHours = securitySettings?.sessionTimeoutHours ?? 12;

    const strengthError = validatePasswordStrength(newPassword, minLength);
    if (strengthError) {
      return NextResponse.json({ error: strengthError }, { status: 400 });
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: sessionUser.id },
    });

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 403 }
      );
    }

    if (verifyPassword(newPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "New password must be different from your current password." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(newPassword),
        mustChangePassword: false,
        passwordChangedAt: new Date(),
        tokenVersion: { increment: 1 },
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "PASSWORD_CHANGE",
      entityType: "User",
      entityId: user.id,
      ipAddress: getClientIp(req),
    });

    // Re-issue cookie for the current device with updated tokenVersion (invalidates all other sessions)
    const token = signSessionToken({
      userId: updated.id,
      role: updated.role as UserRole,
      tv: updated.tokenVersion,
      exp: Date.now() + 1000 * 60 * 60 * sessionHours,
    });

    const res = NextResponse.json({
      ok: true,
      message: "Password updated successfully. Other active sessions have been signed out.",
    });

    const isHttps =
      req.url.startsWith("https://") ||
      req.headers.get("x-forwarded-proto") === "https";

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * sessionHours,
    });

    return res;
  } catch (err) {
    console.error("Password change error:", err);
    return NextResponse.json({ error: "Failed to change password." }, { status: 500 });
  }
}
