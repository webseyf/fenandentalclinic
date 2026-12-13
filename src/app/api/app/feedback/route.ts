import { NextResponse } from "next/server";
import { FeedbackStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin, getClientIp, recordAuditEvent, requirePermission } from "@/lib/auth";

const VALID_STATUSES: FeedbackStatus[] = [
  "NEW",
  "UNDER_REVIEW",
  "RESOLVED",
  "APPROVED_FOR_PUBLICATION",
  "REJECTED",
  "PUBLISHED",
];

export async function GET() {
  try {
    await requirePermission("feedback:manage");
    const submissions = await prisma.patientFeedback.findMany({
      include: {
        reviewedBy: { select: { fullName: true } },
        history: {
          include: { actor: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ submissions });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load patient feedback" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    if (!assertSameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await requirePermission("feedback:manage");
    const body = await req.json();

    if (!body.id) {
      return NextResponse.json({ error: "Feedback id is required." }, { status: 400 });
    }

    const existing = await prisma.patientFeedback.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: "Feedback record not found." }, { status: 404 });
    }

    const nextStatus: FeedbackStatus = body.status || existing.status;
    if (!VALID_STATUSES.includes(nextStatus)) {
      return NextResponse.json({ error: "Invalid feedback status." }, { status: 400 });
    }

    if (
      ["APPROVED_FOR_PUBLICATION", "PUBLISHED"].includes(nextStatus) ||
      (existing.status === "PUBLISHED" && nextStatus !== "PUBLISHED")
    ) {
      await requirePermission("feedback:publish");
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (nextStatus !== existing.status || body.historyNote) {
        await tx.feedbackHistory.create({
          data: {
            feedbackId: existing.id,
            fromStatus: existing.status,
            toStatus: nextStatus,
            note: body.historyNote?.trim() || null,
            actorId: user.id,
          },
        });
      }

      return tx.patientFeedback.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          category: body.category !== undefined ? body.category?.trim() || null : undefined,
          internalNotes:
            body.internalNotes !== undefined ? body.internalNotes?.trim() || null : undefined,
          resolutionNotes:
            body.resolutionNotes !== undefined ? body.resolutionNotes?.trim() || null : undefined,
          displayName:
            body.displayName !== undefined ? body.displayName?.trim() || null : undefined,
          isAnonymous:
            body.isAnonymous !== undefined ? Boolean(body.isAnonymous) : undefined,
          reviewedById: user.id,
          reviewedAt: new Date(),
          publishedAt:
            nextStatus === "PUBLISHED"
              ? existing.publishedAt || new Date()
              : nextStatus !== existing.status
              ? null
              : existing.publishedAt,
        },
      });
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: `FEEDBACK_${nextStatus}`,
      entityType: "PatientFeedback",
      entityId: updated.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ submission: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update feedback" }, { status: 500 });
  }
}

