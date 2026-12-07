import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("reception:manage");
    const messages = await prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({ messages });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requirePermission("reception:manage");
    const { id, status } = (await req.json()) as { id: string; status: string };
    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { status },
    });
    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "CONTACT_MESSAGE_STATUS",
      entityType: "ContactMessage",
      entityId: id,
      details: { status },
    });
    return NextResponse.json({ message: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update message" }, { status: 500 });
  }
}

