import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordAuditEvent, requirePermission } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await requirePermission("clinical:write");
    const body = await req.json();

    const visit = await prisma.clinicalVisit.create({
      data: {
        patientId: body.patientId,
        appointmentId: body.appointmentId || null,
        dentistId: user.id,
        chiefComplaint: body.chiefComplaint || null,
        historyOfPresentIllness: body.historyOfPresentIllness || null,
        medicalHistoryReview: body.medicalHistoryReview || null,
        clinicalExamination: body.clinicalExamination || null,
        diagnosis: body.diagnosis || null,
        treatmentPerformed: body.treatmentPerformed || null,
        clinicalNotes: body.clinicalNotes || null,
        followUpInstructions: body.followUpInstructions || null,
        status: "DRAFT",
        amendmentOfId: body.amendmentOfId || null,
        amendmentReason: body.amendmentReason || null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: body.amendmentOfId ? "CLINICAL_VISIT_AMENDMENT" : "CLINICAL_VISIT_DRAFT",
      entityType: "ClinicalVisit",
      entityId: visit.id,
      details: { patientId: body.patientId },
    });

    return NextResponse.json({ visit }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to save clinical visit" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requirePermission("clinical:write");
    const body = await req.json();
    const existing = await prisma.clinicalVisit.findUnique({ where: { id: body.id } });
    if (!existing) {
      return NextResponse.json({ error: "Clinical visit not found" }, { status: 404 });
    }
    if (existing.status === "FINALIZED") {
      return NextResponse.json(
        {
          error:
            "Finalized clinical records are immutable. Create an amendment record to preserve history.",
        },
        { status: 409 }
      );
    }

    const finalize = Boolean(body.finalize);
    if (finalize) {
      await requirePermission("clinical:finalize");
    }

    const visit = await prisma.clinicalVisit.update({
      where: { id: body.id },
      data: {
        chiefComplaint: body.chiefComplaint ?? existing.chiefComplaint,
        historyOfPresentIllness: body.historyOfPresentIllness ?? existing.historyOfPresentIllness,
        medicalHistoryReview: body.medicalHistoryReview ?? existing.medicalHistoryReview,
        clinicalExamination: body.clinicalExamination ?? existing.clinicalExamination,
        diagnosis: body.diagnosis ?? existing.diagnosis,
        treatmentPerformed: body.treatmentPerformed ?? existing.treatmentPerformed,
        clinicalNotes: body.clinicalNotes ?? existing.clinicalNotes,
        followUpInstructions: body.followUpInstructions ?? existing.followUpInstructions,
        status: finalize ? "FINALIZED" : "DRAFT",
        finalizedAt: finalize ? new Date() : null,
      },
    });

    await recordAuditEvent({
      actorId: user.id,
      actorRole: user.role,
      action: finalize ? "CLINICAL_VISIT_FINALIZE" : "CLINICAL_VISIT_UPDATE",
      entityType: "ClinicalVisit",
      entityId: visit.id,
    });

    return NextResponse.json({ visit });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "ERROR";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update clinical visit" }, { status: 500 });
  }
}

