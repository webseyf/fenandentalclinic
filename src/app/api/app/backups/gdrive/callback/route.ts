import { NextResponse } from "next/server";
import { requirePermission, recordAuditEvent, getClientIp } from "@/lib/auth";
import { exchangeGoogleAuthCode, verifyOAuthState } from "@/lib/google-drive";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = `${url.protocol}//${url.host}`;
  const redirectBack = (status: string, msg?: string) =>
    NextResponse.redirect(
      `${origin}/app/backups?gdrive=${encodeURIComponent(status)}${
        msg ? `&msg=${encodeURIComponent(msg)}` : ""
      }`
    );

  try {
    const user = await requirePermission("backups:manage");
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const errParam = url.searchParams.get("error");

    if (errParam) {
      return redirectBack("error", errParam);
    }
    if (!code || !state) {
      return redirectBack("error", "Missing OAuth authorization code or state.");
    }

    const verified = verifyOAuthState(state);
    if (!verified || verified.userId !== user.id) {
      return redirectBack("error", "Invalid or expired OAuth state.");
    }

    const { accountEmail } = await exchangeGoogleAuthCode(code, origin);

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "GDRIVE_CONNECT",
      entityType: "GoogleDriveConfig",
      entityId: "default",
      ipAddress: getClientIp(req),
      details: { accountEmail },
    });

    return redirectBack("connected");
  } catch (err) {
    return redirectBack(
      "error",
      err instanceof Error ? err.message : "Google Drive connection failed"
    );
  }
}

