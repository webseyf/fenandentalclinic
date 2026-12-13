import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  getClientIp,
  recordAuditEvent,
  requirePermission,
} from "@/lib/auth";
import {
  BACKUPS_DIR,
  createFullSystemBackup,
  inspectBackupArchive,
  restoreFullSystemBackup,
} from "@/lib/backup-service";
import {
  isGoogleDriveEnvConfigured,
  uploadBackupToGoogleDrive,
} from "@/lib/google-drive";

export async function GET() {
  try {
    await requirePermission("backups:manage");
    const [backups, config, gdrive, restoreLogs] = await Promise.all([
      prisma.systemBackup.findMany({
        include: { createdBy: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.backupConfig.findUnique({ where: { id: "default" } }),
      prisma.googleDriveConfig.findUnique({
        where: { id: "default" },
        select: {
          isConnected: true,
          accountEmail: true,
          folderId: true,
          folderName: true,
          connectedAt: true,
        },
      }),
      prisma.backupRestoreLog.findMany({
        include: { restoredBy: { select: { fullName: true } } },
        orderBy: { restoredAt: "desc" },
        take: 20,
      }),
    ]);

    return NextResponse.json({
      backups: backups.map((b) => ({ ...b, sizeBytes: Number(b.sizeBytes) })),
      config,
      gdrive: gdrive || { isConnected: false },
      gdriveEnvConfigured: isGoogleDriveEnvConfigured(),
      restoreLogs,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load backup center" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("backups:manage");
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const action = String(form.get("action") || "inspect");
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Backup .zip file is required." }, { status: 400 });
      }
      const zipBuffer = Buffer.from(await file.arrayBuffer());

      if (action === "inspect") {
        const inspected = await inspectBackupArchive(zipBuffer);
        return NextResponse.json({
          valid: true,
          filename: file.name,
          manifest: inspected.manifest,
          fileCount: inspected.fileEntries.length,
        });
      }

      if (action === "restore") {
        const result = await restoreFullSystemBackup({
          zipBuffer,
          backupFilename: file.name,
          actorId: user.id,
        });
        await recordAuditEvent({
          actorId: user.id,
          actorRole: user.role,
          action: "SYSTEM_BACKUP_RESTORE",
          entityType: "SystemBackup",
          ipAddress: getClientIp(req),
          details: { filename: file.name, ...result },
        });
        return NextResponse.json({ ok: true, ...result });
      }

      return NextResponse.json({ error: "Unsupported multipart action." }, { status: 400 });
    }

    const body = await req.json();
    const action = body.action || "create";

    if (action === "create") {
      const created = await createFullSystemBackup({
        actorId: user.id,
        triggerType: "MANUAL",
        notes: body.notes?.trim() || null,
      });

      const cfg = await prisma.backupConfig.findUnique({ where: { id: "default" } });
      const gdrive = await prisma.googleDriveConfig.findUnique({ where: { id: "default" } });
      if (cfg?.autoUploadGdrive && gdrive?.isConnected) {
        try {
          await uploadBackupToGoogleDrive(created.backup.id);
        } catch (err) {
          console.error("Auto Google Drive upload failed:", err);
        }
      }

      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "SYSTEM_BACKUP_CREATE",
        entityType: "SystemBackup",
        entityId: created.backup.id,
        ipAddress: getClientIp(req),
        details: {
          filename: created.backup.filename,
          recordCount: created.backup.recordCount,
          fileCount: created.backup.fileCount,
        },
      });

      return NextResponse.json({ backup: created.backup, manifest: created.manifest }, { status: 201 });
    }

    if (action === "upload_gdrive" && body.backupId) {
      const updated = await uploadBackupToGoogleDrive(body.backupId);
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "BACKUP_GDRIVE_UPLOAD",
        entityType: "SystemBackup",
        entityId: body.backupId,
        ipAddress: getClientIp(req),
      });
      return NextResponse.json({ backup: updated });
    }

    if (action === "restore" && body.backupId) {
      const rec = await prisma.systemBackup.findUnique({ where: { id: body.backupId } });
      if (!rec) {
        return NextResponse.json({ error: "Backup record not found." }, { status: 404 });
      }
      const zipPath = path.join(BACKUPS_DIR, path.basename(rec.filename));
      const zipBuffer = await fs.readFile(zipPath);
      const result = await restoreFullSystemBackup({
        zipBuffer,
        backupFilename: rec.filename,
        actorId: user.id,
      });
      await recordAuditEvent({
        actorId: user.id,
        actorRole: user.role,
        action: "SYSTEM_BACKUP_RESTORE",
        entityType: "SystemBackup",
        entityId: rec.id,
        ipAddress: getClientIp(req),
        details: { filename: rec.filename, ...result },
      });
      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json({ error: "Invalid backup action." }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (msg === "INVALID_BACKUP_STRUCTURE") {
      return NextResponse.json({ error: "Invalid backup archive: missing manifest.json or database.json." }, { status: 400 });
    }
    if (msg === "CHECKSUM_MISMATCH") {
      return NextResponse.json({ error: "Backup integrity verification failed (SHA-256 mismatch)." }, { status: 400 });
    }
    if (msg === "INCOMPATIBLE_BACKUP_DATA") {
      return NextResponse.json({ error: "Backup archive is incompatible with this clinic schema." }, { status: 400 });
    }
    console.error("Backup POST error:", err);
    return NextResponse.json({ error: msg || "Backup operation failed" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("backups:manage");
    const body = await req.json();

    const updated = await prisma.backupConfig.upsert({
      where: { id: "default" },
      update: {
        autoBackupEnabled:
          body.autoBackupEnabled !== undefined ? Boolean(body.autoBackupEnabled) : undefined,
        frequency: body.frequency || undefined,
        retentionCount:
          body.retentionCount !== undefined
            ? Math.max(1, Math.min(100, Math.trunc(Number(body.retentionCount))))
            : undefined,
        autoUploadGdrive:
          body.autoUploadGdrive !== undefined ? Boolean(body.autoUploadGdrive) : undefined,
      },
      create: {
        id: "default",
        autoBackupEnabled: Boolean(body.autoBackupEnabled),
        frequency: body.frequency || "DAILY",
        retentionCount: Math.max(1, Math.trunc(Number(body.retentionCount) || 10)),
        autoUploadGdrive: Boolean(body.autoUploadGdrive),
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "BACKUP_CONFIG_UPDATE",
      entityType: "BackupConfig",
      entityId: "default",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ config: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update backup schedule" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("backups:manage");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Backup id is required." }, { status: 400 });
    }
    const backup = await prisma.systemBackup.findUnique({ where: { id } });
    if (!backup) {
      return NextResponse.json({ error: "Backup not found." }, { status: 404 });
    }
    try {
      await fs.unlink(path.join(BACKUPS_DIR, path.basename(backup.filename)));
    } catch {
      // already absent
    }
    await prisma.systemBackup.delete({ where: { id } });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "SYSTEM_BACKUP_DELETE",
      entityType: "SystemBackup",
      entityId: id,
      ipAddress: getClientIp(req),
      details: { filename: backup.filename },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to delete backup" }, { status: 500 });
  }
}

