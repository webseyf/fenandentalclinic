import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "fenan_session";

export type UserRole =
  | "SUPER_ADMIN"
  | "CLINIC_MANAGER"
  | "DENTIST"
  | "DENTAL_ASSISTANT"
  | "RECEPTIONIST"
  | "ACCOUNTANT"
  | "INVENTORY_MANAGER";

export type Permission =
  | "dashboard:view"
  | "reception:manage"
  | "patients:view"
  | "patients:write"
  | "appointments:view"
  | "appointments:write"
  | "clinical:view"
  | "clinical:write"
  | "clinical:finalize"
  | "prescriptions:issue"
  | "treatment_plans:write"
  | "imaging:view"
  | "imaging:write"
  | "billing:view"
  | "billing:write"
  | "billing:discount"
  | "billing:refund"
  | "inventory:view"
  | "inventory:write"
  | "lab:manage"
  | "staff:manage"
  | "reports:view"
  | "settings:manage"
  | "audit:view";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  SUPER_ADMIN: [
    "dashboard:view",
    "reception:manage",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "clinical:view",
    "clinical:write",
    "clinical:finalize",
    "prescriptions:issue",
    "treatment_plans:write",
    "imaging:view",
    "imaging:write",
    "billing:view",
    "billing:write",
    "billing:discount",
    "billing:refund",
    "inventory:view",
    "inventory:write",
    "lab:manage",
    "staff:manage",
    "reports:view",
    "settings:manage",
    "audit:view",
  ],
  CLINIC_MANAGER: [
    "dashboard:view",
    "reception:manage",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "clinical:view",
    "imaging:view",
    "billing:view",
    "billing:write",
    "billing:discount",
    "billing:refund",
    "inventory:view",
    "inventory:write",
    "lab:manage",
    "staff:manage",
    "reports:view",
    "settings:manage",
    "audit:view",
  ],
  DENTIST: [
    "dashboard:view",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "clinical:view",
    "clinical:write",
    "clinical:finalize",
    "prescriptions:issue",
    "treatment_plans:write",
    "imaging:view",
    "imaging:write",
    "lab:manage",
    "billing:view",
  ],
  DENTAL_ASSISTANT: [
    "dashboard:view",
    "patients:view",
    "appointments:view",
    "clinical:view",
    "imaging:view",
    "imaging:write",
    "inventory:view",
    "lab:manage",
  ],
  RECEPTIONIST: [
    "dashboard:view",
    "reception:manage",
    "patients:view",
    "patients:write",
    "appointments:view",
    "appointments:write",
    "billing:view",
    "billing:write",
  ],
  ACCOUNTANT: [
    "dashboard:view",
    "patients:view",
    "billing:view",
    "billing:write",
    "billing:discount",
    "billing:refund",
    "reports:view",
    "inventory:view",
  ],
  INVENTORY_MANAGER: [
    "dashboard:view",
    "inventory:view",
    "inventory:write",
    "reports:view",
  ],
};

export function hasPermission(role: string, permission: Permission): boolean {
  const perms = ROLE_PERMISSIONS[role as UserRole];
  if (!perms) return false;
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

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 5) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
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
  if (!origin || !host) return true; // Non-browser API clients without Origin header
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) return "Password must be at least 10 characters long.";
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include a number.";
  return null;
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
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
      specialty: true,
      isActive: true,
    },
  });
  if (!user || !user.isActive) return null;
  return user;
}

export async function requirePermission(permission: Permission) {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!hasPermission(user.role, permission)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function recordAuditEvent(params: {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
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
        details: params.details ? JSON.stringify(params.details) : null,
      },
    });
  } catch (err) {
    console.error("Failed to record audit event:", err);
  }
}

export function formatEtb(amount: number): string {
  return `ETB ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

