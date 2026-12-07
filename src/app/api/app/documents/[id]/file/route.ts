import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

const PRIVATE_STORAGE_DIR = path.join(process.cwd(), "storage", "clinical-files");

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission("imaging:view");
    const { id } = await context.params;

    const doc = await prisma.patientDocument.findUnique({ where: { id } });
    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    if (!doc.fileUrl || doc.fileUrl === "metadata-only" || doc.fileUrl.includes("..") || doc.fileUrl.includes("/")) {
      return NextResponse.json({ error: "No binary file stored for this record." }, { status: 404 });
    }

    const filePath = path.join(PRIVATE_STORAGE_DIR, path.basename(doc.fileUrl));
    const buf = await fs.readFile(filePath);

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "DOCUMENT_ACCESS",
      entityType: "PatientDocument",
      entityId: doc.id,
    });

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${path.basename(doc.fileUrl)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "File not available." }, { status: 404 });
  }
}

