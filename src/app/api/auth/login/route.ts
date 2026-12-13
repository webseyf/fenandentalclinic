import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  checkLoginRateLimit,
  clearLoginFailures,
  getClientIp,
  recordAuditEvent,
  recordLoginFailure,
  recordLoginHistory,
  signSessionToken,
  verifyPassword,
  type UserRole,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const { email, password } = (await req.json()) as {
      email?: string;
      password?: string;
    };

    if (!email?.trim() || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || null;

    const securitySettings = await prisma.clinicSetting
      .findUnique({
        where: { id: "default" },
        select: { maxLoginAttempts: true, sessionTimeoutHours: true },
      })
      .catch(() => null);

    const maxAttempts = securitySettings?.maxLoginAttempts ?? 5;
    const sessionHours = securitySettings?.sessionTimeoutHours ?? 12;

    const rateKey = `${ip}:${normalizedEmail}`;
    const rate = checkLoginRateLimit(rateKey, maxAttempts);

    if (!rate.allowed) {
      await Promise.all([
        recordLoginHistory({
          email: normalizedEmail,
          success: false,
          ipAddress: ip,
          userAgent,
          reason: "RATE_LIMITED",
        }),
        recordAuditEvent({
          actorRole: "ANONYMOUS",
          action: "LOGIN_RATE_LIMITED",
          entityType: "User",
          ipAddress: ip,
          details: { email: normalizedEmail, retryAfterSec: rate.retryAfterSec },
        }),
      ]);
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Try again in ${rate.retryAfterSec} seconds.`,
        },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
      recordLoginFailure(rateKey);
      await Promise.all([
        recordLoginHistory({
          userId: user?.id ?? null,
          email: normalizedEmail,
          success: false,
          ipAddress: ip,
          userAgent,
          reason: !user ? "UNKNOWN_EMAIL" : !user.isActive ? "INACTIVE" : "INVALID_PASSWORD",
        }),
        recordAuditEvent({
          actorId: user?.id ?? null,
          actorRole: user?.role ?? "ANONYMOUS",
          action: "LOGIN_FAILED",
          entityType: "User",
          ipAddress: ip,
          details: { email: normalizedEmail },
        }),
      ]);
      return NextResponse.json(
        { error: "Invalid credentials or inactive account." },
        { status: 401 }
      );
    }

    clearLoginFailures(rateKey);

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const ttlMs = 1000 * 60 * 60 * sessionHours;
    const token = signSessionToken({
      userId: user.id,
      role: user.role as UserRole,
      tv: user.tokenVersion,
      exp: Date.now() + ttlMs,
    });

    await Promise.all([
      recordLoginHistory({
        userId: user.id,
        email: normalizedEmail,
        success: true,
        ipAddress: ip,
        userAgent,
        reason: "SUCCESS",
      }),
      recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "LOGIN",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
      }),
    ]);

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });

    const originHeader = req.headers.get("origin") || req.headers.get("referer") || "";
    const isHttps = originHeader
      ? originHeader.startsWith("https://")
      : req.url.startsWith("https://") ||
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
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
