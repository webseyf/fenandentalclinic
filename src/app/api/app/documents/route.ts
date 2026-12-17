import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { DocumentCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";

const PRIVATE_STORAGE_DIR = path.join(process.cwd(), "storage", "clinical-files");
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET() {
  try {
    await requirePermission("imaging:view");
    const [documents, patients] = await Promise.all([
      prisma.patientDocument.findMany({
        include: {
          patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
        },
        orderBy: { uploadedAt: "desc" },
      }),
      prisma.patient.findMany({
        select: { id: true, patientCode: true, fullName: true, phone: true },
        orderBy: { fullName: "asc" },
      }),
    ]);
    return NextResponse.json({ documents, patients });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load documents" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("imaging:write");

    const contentType = req.headers.get("content-type") || "";
    let patientId = "";
    let title = "";
    let category = "";
    let notes: string | null = null;
    let storedFileKey = "";
    let mimeType = "application/octet-stream";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      patientId = String(form.get("patientId") || "");
      title = String(form.get("title") || "");
      category = String(form.get("category") || "");
      notes = form.get("notes") ? String(form.get("notes")) : null;
      const file = form.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Clinical file is required." }, { status: 400 });
      }
      if (!ALLOWED_MIME_TYPES[file.type]) {
        return NextResponse.json(
          { error: "Unsupported file type. Allowed: JPEG, PNG, WebP, PDF." },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "File exceeds 10 MB limit." },
          { status: 400 }
        );
      }

      await fs.mkdir(PRIVATE_STORAGE_DIR, { recursive: true });
      const ext = ALLOWED_MIME_TYPES[file.type];
      storedFileKey = `${crypto.randomUUID()}${ext}`;
      mimeType = file.type;
      const buf = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(path.join(PRIVATE_STORAGE_DIR, storedFileKey), buf);
    } else {
      const body = await req.json();
      patientId = body.patientId || "";
      title = body.title || "";
      category = body.category || "";
      notes = body.notes || null;
      mimeType = body.mimeType || "application/pdf";
      storedFileKey = "metadata-only";
    }

    if (!patientId || !title.trim() || !category) {
      return NextResponse.json(
        { error: "Patient, title, and category are required." },
        { status: 400 }
      );
    }

    const allowedCategories: DocumentCategory[] = [
      "XRAY",
      "INTRAORAL_PHOTO",
      "CONSENT",
      "LAB_RESULT",
      "EXTERNAL_DOC",
    ];
    if (!allowedCategories.includes(category as DocumentCategory)) {
      return NextResponse.json({ error: "Invalid document category." }, { status: 400 });
    }

    const doc = await prisma.patientDocument.create({
      data: {
        patientId,
        title: title.trim(),
        category: category as DocumentCategory,
        fileUrl: storedFileKey,
        mimeType,
        notes: notes?.trim() || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "DOCUMENT_ATTACH",
      entityType: "PatientDocument",
      entityId: doc.id,
      details: { patientId, category, mimeType },
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to attach document" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("imaging:write");
    const body = await req.json();
    const { id, patientId, title, category, notes } = body as {
      id?: string;
      patientId?: string;
      title?: string;
      category?: string;
      notes?: string;
    };

    if (!id || !title?.trim()) {
      return NextResponse.json({ error: "Document id and title are required." }, { status: 400 });
    }

    const allowedCategories: DocumentCategory[] = [
      "XRAY",
      "INTRAORAL_PHOTO",
      "CONSENT",
      "LAB_RESULT",
      "EXTERNAL_DOC",
    ];
    if (category && !allowedCategories.includes(category as DocumentCategory)) {
      return NextResponse.json({ error: "Invalid document category." }, { status: 400 });
    }

    const updated = await prisma.patientDocument.update({
      where: { id },
      data: {
        patientId: patientId || undefined,
        title: title.trim(),
        category: category ? (category as DocumentCategory) : undefined,
        notes: notes !== undefined ? notes?.trim() || null : undefined,
      },
      include: {
        patient: { select: { id: true, patientCode: true, fullName: true, phone: true } },
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "DOCUMENT_UPDATE",
      entityType: "PatientDocument",
      entityId: updated.id,
      ipAddress: getClientIp(req),
      details: { title: updated.title, category: updated.category },
    });

    return NextResponse.json({ document: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update document" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("imaging:write");
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Document id is required." }, { status: 400 });
    }

    const existing = await prisma.patientDocument.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    await prisma.patientDocument.delete({ where: { id } });

    if (
      existing.fileUrl &&
      existing.fileUrl !== "metadata-only" &&
      !existing.fileUrl.includes("..") &&
      !existing.fileUrl.includes("/")
    ) {
      const target = path.join(PRIVATE_STORAGE_DIR, path.basename(existing.fileUrl));
      await fs.unlink(target).catch(() => {});
    }

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "DOCUMENT_DELETE",
      entityType: "PatientDocument",
      entityId: id,
      ipAddress: getClientIp(req),
      details: { title: existing.title, patientId: existing.patientId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to delete document" }, { status: 500 });
  }
}
