import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  assertSameOrigin,
  checkLoginRateLimit,
  clearLoginFailures,
  recordAuditEvent,
  recordLoginFailure,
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
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rateKey = `${ip}:${normalizedEmail}`;
    const rate = checkLoginRateLimit(rateKey);

    if (!rate.allowed) {
      await recordAuditEvent({
        actorRole: "ANONYMOUS",
        action: "LOGIN_RATE_LIMITED",
        entityType: "User",
        details: { email: normalizedEmail, retryAfterSec: rate.retryAfterSec },
      });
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
      await recordAuditEvent({
        actorId: user?.id ?? null,
        actorRole: user?.role ?? "ANONYMOUS",
        action: "LOGIN_FAILED",
        entityType: "User",
        details: { email: normalizedEmail },
      });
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

    const token = signSessionToken({
      userId: user.id,
      role: user.role as UserRole,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "LOGIN",
      entityType: "User",
      entityId: user.id,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    });

    const isHttps =
      req.url.startsWith("https://") ||
      req.headers.get("x-forwarded-proto") === "https";

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
