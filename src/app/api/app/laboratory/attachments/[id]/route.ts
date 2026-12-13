import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

const LAB_STORAGE_DIR = path.join(process.cwd(), "storage", "lab-files");

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requirePermission("lab:manage");
    const { id } = await context.params;
    const att = await prisma.labCaseAttachment.findUnique({ where: { id } });
    if (!att) {
      return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
    }
    const safeName = path.basename(att.fileKey);
    const buf = await fs.readFile(path.join(LAB_STORAGE_DIR, safeName));
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": att.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "File unavailable" }, { status: 404 });
  }
}

