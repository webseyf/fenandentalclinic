import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";
import {
  buildGoogleAuthUrl,
  createGoogleDriveFolder,
  listGoogleDriveFolders,
} from "@/lib/google-drive";

export async function GET(req: Request) {
  try {
    const user = await requirePermission("backups:manage");
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "folders";

    if (action === "auth-url") {
      const origin = `${url.protocol}//${url.host}`;
      const authUrl = buildGoogleAuthUrl(origin, user.id);
      return NextResponse.json({ authUrl });
    }

    if (action === "folders") {
      const folders = await listGoogleDriveFolders();
      return NextResponse.json({ folders });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "GOOGLE_OAUTH_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Google Drive OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in environment variables.",
        },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("backups:manage");
    const body = await req.json();

    if (body.action === "disconnect") {
      await prisma.googleDriveConfig.upsert({
        where: { id: "default" },
        update: {
          isConnected: false,
          accountEmail: null,
          encryptedTokens: null,
          folderId: null,
          folderName: null,
          connectedAt: null,
        },
        create: { id: "default", isConnected: false },
      });
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "GDRIVE_DISCONNECT",
        entityType: "GoogleDriveConfig",
        entityId: "default",
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "create-folder") {
      if (!body.name?.trim()) {
        return NextResponse.json({ error: "Folder name is required." }, { status: 400 });
      }
      const folder = await createGoogleDriveFolder(body.name.trim());
      await prisma.googleDriveConfig.update({
        where: { id: "default" },
        data: { folderId: folder.id, folderName: folder.name },
      });
      return NextResponse.json({ folder }, { status: 201 });
    }

    if (body.action === "select-folder") {
      await prisma.googleDriveConfig.update({
        where: { id: "default" },
        data: {
          folderId: body.folderId || null,
          folderName: body.folderName || null,
        },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

