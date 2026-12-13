import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

const EXPENSE_STORAGE_DIR = path.join(process.cwd(), "storage", "expenses");

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requirePermission("expenses:view");
    const { id } = await context.params;
    const expense = await prisma.expense.findUnique({ where: { id } });
    if (!expense || !expense.attachmentKey) {
      return NextResponse.json({ error: "Receipt file not found." }, { status: 404 });
    }
    const safeName = path.basename(expense.attachmentKey);
    const buf = await fs.readFile(path.join(EXPENSE_STORAGE_DIR, safeName));
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": expense.attachmentMime || "application/octet-stream",
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Receipt unavailable" }, { status: 404 });
  }
}

