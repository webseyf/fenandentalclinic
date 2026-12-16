import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import {
  DEFAULT_ROLE_PERMISSIONS,
  hasDefaultPermission,
  type Permission,
  type UserRole,
} from "./permissions";

export type { Permission, UserRole };
export const SESSION_COOKIE_NAME = "fenan_session";

// Cache role permission overrides in memory for 30s to avoid DB lookup on every check
let rolePermCache: { data: Record<string, Permission[]>; expiresAt: number } | null = null;

export function invalidateRolePermissionCache() {
  rolePermCache = null;
}

export async function getEffectivePermissions(role: string): Promise<Permission[]> {
  if (role === "SUPER_ADMIN") {
    return DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN;
  }
  const now = Date.now();
  if (!rolePermCache || now > rolePermCache.expiresAt) {
    try {
      const rows = await prisma.rolePermissionConfig.findMany();
      const map: Record<string, Permission[]> = {};
      for (const r of rows) {
        try {
          const parsed = JSON.parse(r.permissionsJson);
          if (Array.isArray(parsed)) {
            map[r.role] = parsed as Permission[];
          }
        } catch {
          // ignore malformed JSON
        }
      }
      rolePermCache = { data: map, expiresAt: now + 30_000 };
    } catch {
      return DEFAULT_ROLE_PERMISSIONS[role as UserRole] ?? [];
    }
  }
  return rolePermCache.data[role] ?? DEFAULT_ROLE_PERMISSIONS[role as UserRole] ?? [];
}

export function hasPermission(role: string, permission: Permission): boolean {
  return hasDefaultPermission(role, permission);
}

export async function hasEffectivePermission(
  role: string,
  permission: Permission
): Promise<boolean> {
  const perms = await getEffectivePermissions(role);
  return perms.includes(permission);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
    throw new Error("FATAL: SESSION_SECRET must be set (>= 32 chars) in production.");
  }
  return secret || "fenan-dental-clinic-local-dev-only-secret-key-32ch";
}

// In-memory sliding-window rate limiter for login attempts (5 failures / 15 min)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(
  key: string,
  maxAttempts = 5
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts.entries()) {
      if (now > v.resetAt) loginAttempts.delete(k);
    }
  }
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(key: string) {
  loginAttempts.delete(key);
}

export function assertSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  const fwdHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (!origin || (!host && !fwdHost)) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host || (Boolean(fwdHost) && originHost === fwdHost);
  } catch {
    return false;
  }
}

export function validatePasswordStrength(password: string, minLength = 10): string | null {
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters long.`;
  }
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include a number.";
  return null;
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  tv?: number;
  exp: number;
}

export function signSessionToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      title: true,
      specialty: true,
      isDentist: true,
      isActive: true,
      mustChangePassword: true,
      tokenVersion: true,
    },
  });
  if (!user || !user.isActive) return null;
  if ((payload.tv ?? 0) !== user.tokenVersion) return null;
  const permissions = await getEffectivePermissions(user.role);
  return { ...user, permissions };
}

export async function requirePermission(permission: Permission) {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!user.permissions.includes(permission)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function requireAnyPermission(permissions: Permission[]) {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!permissions.some((p) => user.permissions.includes(p))) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local"
  );
}

export async function recordAuditEvent(params: {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  ipAddress?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.auditEvent.create({
      data: {
        actorId: params.actorId ?? null,
        actorRole: params.actorRole,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        ipAddress: params.ipAddress ?? null,
        details: params.details ? JSON.stringify(params.details) : null,
      },
    });
  } catch (err) {
    console.error("Failed to record audit event:", err);
  }
}

export async function recordFinancialAudit(params: {
  actorId?: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  referenceNumber?: string | null;
  amountEtb?: number | string | null;
  previousValue?: unknown;
  newValue?: unknown;
  notes?: string | null;
}) {
  try {
    await prisma.financialAuditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        referenceNumber: params.referenceNumber ?? null,
        amountEtb: params.amountEtb !== undefined && params.amountEtb !== null ? params.amountEtb : null,
        previousValue:
          params.previousValue !== undefined ? JSON.stringify(params.previousValue) : null,
        newValue: params.newValue !== undefined ? JSON.stringify(params.newValue) : null,
        notes: params.notes ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record financial audit:", err);
  }
}

export async function recordLoginHistory(params: {
  userId?: string | null;
  email: string;
  success: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
  reason?: string | null;
}) {
  try {
    await prisma.loginHistory.create({
      data: {
        userId: params.userId ?? null,
        email: params.email,
        success: params.success,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
        reason: params.reason ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to record login history:", err);
  }
}

export function formatEtb(amount: number | string | { toString(): string }): string {
  const numeric = typeof amount === "number" ? amount : Number(amount.toString());
  return `ETB ${numeric.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
