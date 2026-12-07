import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, getSessionUser, recordAuditEvent } from "@/lib/auth";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "LOGOUT",
      entityType: "User",
      entityId: user.id,
    });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}

