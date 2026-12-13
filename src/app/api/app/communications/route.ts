import { NextResponse } from "next/server";
import { CommunicationChannel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    await requirePermission("appointments:view");
    const { searchParams } = new URL(req.url);
    const patientId = searchParams.get("patientId");
    const appointmentId = searchParams.get("appointmentId");

    const logs = await prisma.communicationLog.findMany({
      where: {
        ...(patientId ? { patientId } : {}),
        ...(appointmentId ? { appointmentId } : {}),
      },
      include: {
        sentBy: { select: { fullName: true } },
        patient: { select: { patientCode: true, fullName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ logs });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load communications" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("appointments:write");
    const body = await req.json();

    if (!body.recipient?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: "Recipient and message content are required." },
        { status: 400 }
      );
    }

    const allowed: CommunicationChannel[] = ["WHATSAPP", "SMS", "EMAIL", "PHONE"];
    const channel: CommunicationChannel = allowed.includes(body.channel)
      ? body.channel
      : "WHATSAPP";

    const log = await prisma.communicationLog.create({
      data: {
        patientId: body.patientId || null,
        appointmentId: body.appointmentId || null,
        channel,
        recipient: body.recipient.trim(),
        subject: body.subject?.trim() || null,
        message: body.message.trim(),
        status: body.status || "LOGGED",
        sentById: user.id,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: "COMMUNICATION_LOG",
      entityType: "CommunicationLog",
      entityId: log.id,
      ipAddress: getClientIp(req),
      details: { channel, appointmentId: body.appointmentId || null },
    });

    return NextResponse.json({ log }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to log communication" }, { status: 500 });
  }
}

