import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";
import { BACKUPS_DIR } from "@/lib/backup-service";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("backups:manage");
    const { id } = await context.params;
    const backup = await prisma.systemBackup.findUnique({ where: { id } });
    if (!backup) {
      return NextResponse.json({ error: "Backup not found." }, { status: 404 });
    }
    const safeName = path.basename(backup.filename);
    const fileBuf = await fs.readFile(path.join(BACKUPS_DIR, safeName));

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "SYSTEM_BACKUP_DOWNLOAD",
      entityType: "SystemBackup",
      entityId: backup.id,
      ipAddress: getClientIp(req),
    });

    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Backup archive not available on disk." }, { status: 404 });
  }
}

