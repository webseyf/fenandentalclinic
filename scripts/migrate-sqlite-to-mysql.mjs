/**
 * Non-destructive SQLite -> MySQL Data Migration Script for Fenan Dental Clinic
 *
 * Usage:
 *   node scripts/migrate-sqlite-to-mysql.mjs              # Migrates non-demo clinic records only
 *   node scripts/migrate-sqlite-to-mysql.mjs --include-demo  # Includes seeded demo records (for staging/QA)
 *
 * Reads prisma/dev.db in read-only mode. Never deletes or modifies SQLite.
 */

import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Prisma, PrismaClient } from "@prisma/client";

const includeDemo = process.argv.includes("--include-demo");
const sqlitePath = path.resolve(process.cwd(), "prisma", "dev.db");

const DEMO_PATIENT_CODES = new Set(["FEN-1001", "FEN-1002", "FEN-1003", "FEN-1004", "FEN-1005"]);
const DEMO_USER_EMAILS = new Set([
  "manager@fenandentalclinic.com",
  "dentist2@fenandentalclinic.com",
  "reception@fenandentalclinic.com",
  "accountant@fenandentalclinic.com",
  "assistant@fenandentalclinic.com",
  "inventory@fenandentalclinic.com",
]);

function toDate(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return new Date(val);
  if (typeof val === "string" && /^\d+$/.test(val)) return new Date(Number(val));
  return new Date(val);
}

function toDec(val) {
  const n = val === null || val === undefined ? 0 : val;
  return new Prisma.Decimal(n).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

function toBool(val) {
  return Boolean(val);
}

async function main() {
  console.log(`Opening SQLite source (read-only): ${sqlitePath}`);
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const prisma = new PrismaClient();

  try {
    const readAll = (table) => sqlite.prepare(`SELECT * FROM "${table}"`).all();

    const rawUsers = readAll("User");
    const rawPatients = readAll("Patient");

    const demoUsersCount = rawUsers.filter((u) => DEMO_USER_EMAILS.has(u.email)).length;
    const demoPatientsCount = rawPatients.filter((p) => DEMO_PATIENT_CODES.has(p.patientCode)).length;
    console.log(
      `Detected ${demoUsersCount} seeded demo staff accounts and ${demoPatientsCount} seeded demo patients.`
    );
    if (!includeDemo) {
      console.log(
        "Demo records will be SKIPPED (pass --include-demo to migrate seeded demo data)."
      );
    }

    const migratedUserIds = new Set();
    const migratedPatientIds = new Set();

    // 1. ClinicSetting
    for (const s of readAll("ClinicSetting")) {
      await prisma.clinicSetting.upsert({
        where: { id: s.id },
        update: {},
        create: {
          id: s.id,
          clinicName: s.clinicName,
          phone: s.phone,
          email: s.email,
          address: s.address,
          workingHours: s.workingHours,
          defaultSlotMinutes: s.defaultSlotMinutes,
          paymentMethods: s.paymentMethods,
        },
      });
    }

    // 2. User
    for (const u of rawUsers) {
      if (!includeDemo && DEMO_USER_EMAILS.has(u.email)) continue;
      await prisma.user.upsert({
        where: { id: u.id },
        update: {},
        create: {
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          phone: u.phone,
          passwordHash: u.passwordHash,
          role: u.role,
          specialty: u.specialty,
          licenseNo: u.licenseNo,
          bio: u.bio,
          isActive: toBool(u.isActive),
          mustChangePassword: toBool(u.mustChangePassword),
          lastLoginAt: toDate(u.lastLoginAt),
          createdAt: toDate(u.createdAt) ?? new Date(),
          updatedAt: toDate(u.updatedAt) ?? new Date(),
        },
      });
      migratedUserIds.add(u.id);
    }

    // 3. Chair & ServiceCatalog
    for (const c of readAll("Chair")) {
      await prisma.chair.upsert({
        where: { id: c.id },
        update: {},
        create: { id: c.id, name: c.name, room: c.room, isActive: toBool(c.isActive) },
      });
    }

    for (const sc of readAll("ServiceCatalog")) {
      await prisma.serviceCatalog.upsert({
        where: { id: sc.id },
        update: {},
        create: {
          id: sc.id,
          slug: sc.slug,
          nameEn: sc.nameEn,
          nameAm: sc.nameAm,
          nameOm: sc.nameOm,
          category: sc.category,
          defaultPriceEtb: toDec(sc.defaultPriceEtb),
          defaultDurationMin: sc.defaultDurationMin,
          isActive: toBool(sc.isActive),
        },
      });
    }

    // 4. Patient
    for (const p of rawPatients) {
      if (!includeDemo && DEMO_PATIENT_CODES.has(p.patientCode)) continue;
      await prisma.patient.upsert({
        where: { id: p.id },
        update: {},
        create: {
          id: p.id,
          patientCode: p.patientCode,
          fullName: p.fullName,
          phone: p.phone,
          email: p.email,
          dateOfBirth: p.dateOfBirth,
          gender: p.gender,
          address: p.address,
          emergencyContactName: p.emergencyContactName,
          emergencyContactPhone: p.emergencyContactPhone,
          medicalHistory: p.medicalHistory,
          allergies: p.allergies,
          currentMedications: p.currentMedications,
          medicalAlerts: p.medicalAlerts,
          dentalHistory: p.dentalHistory,
          notes: p.notes,
          createdAt: toDate(p.createdAt) ?? new Date(),
          updatedAt: toDate(p.updatedAt) ?? new Date(),
        },
      });
      migratedPatientIds.add(p.id);
    }

    // 5. Appointment
    const migratedApptIds = new Set();
    for (const a of readAll("Appointment")) {
      if (a.patientId && !migratedPatientIds.has(a.patientId)) continue;
      const start = toDate(a.scheduledStart);
      const end = toDate(a.scheduledEnd);
      if (!start || !end || end <= start) continue;
      await prisma.appointment.upsert({
        where: { id: a.id },
        update: {},
        create: {
          id: a.id,
          patientId: a.patientId,
          guestName: a.guestName,
          guestPhone: a.guestPhone,
          guestEmail: a.guestEmail,
          dentistId: a.dentistId && migratedUserIds.has(a.dentistId) ? a.dentistId : null,
          chairId: a.chairId,
          serviceSlug: a.serviceSlug,
          serviceName: a.serviceName,
          appointmentType: a.appointmentType,
          scheduledStart: start,
          scheduledEnd: end,
          status: a.status,
          source: a.source,
          isWalkIn: toBool(a.isWalkIn),
          notes: a.notes,
          createdAt: toDate(a.createdAt) ?? new Date(),
          updatedAt: toDate(a.updatedAt) ?? new Date(),
        },
      });
      migratedApptIds.add(a.id);
    }

    // 6. ClinicalVisit
    const migratedVisitIds = new Set();
    for (const v of readAll("ClinicalVisit")) {
      if (!migratedPatientIds.has(v.patientId) || !migratedUserIds.has(v.dentistId)) continue;
      await prisma.clinicalVisit.upsert({
        where: { id: v.id },
        update: {},
        create: {
          id: v.id,
          patientId: v.patientId,
          appointmentId: v.appointmentId && migratedApptIds.has(v.appointmentId) ? v.appointmentId : null,
          dentistId: v.dentistId,
          visitDate: toDate(v.visitDate) ?? new Date(),
          chiefComplaint: v.chiefComplaint,
          historyOfPresentIllness: v.historyOfPresentIllness,
          medicalHistoryReview: v.medicalHistoryReview,
          clinicalExamination: v.clinicalExamination,
          diagnosis: v.diagnosis,
          treatmentPerformed: v.treatmentPerformed,
          clinicalNotes: v.clinicalNotes,
          followUpInstructions: v.followUpInstructions,
          status: v.status,
          finalizedAt: toDate(v.finalizedAt),
          amendmentOfId: v.amendmentOfId,
          amendmentReason: v.amendmentReason,
          createdAt: toDate(v.createdAt) ?? new Date(),
          updatedAt: toDate(v.updatedAt) ?? new Date(),
        },
      });
      migratedVisitIds.add(v.id);
    }

    // 7. ToothRecord, PeriodontalEntry, TreatmentPlan, Prescription, PatientDocument
    for (const t of readAll("ToothRecord")) {
      if (!migratedPatientIds.has(t.patientId)) continue;
      await prisma.toothRecord.upsert({
        where: { id: t.id },
        update: {},
        create: {
          id: t.id,
          patientId: t.patientId,
          visitId: t.visitId && migratedVisitIds.has(t.visitId) ? t.visitId : null,
          fdiNumber: t.fdiNumber,
          dentitionType: t.dentitionType,
          surfaces: t.surfaces,
          category: t.category,
          condition: t.condition,
          procedureName: t.procedureName,
          notes: t.notes,
          recordedAt: toDate(t.recordedAt) ?? new Date(),
        },
      });
    }

    for (const pe of readAll("PeriodontalEntry")) {
      if (!migratedPatientIds.has(pe.patientId)) continue;
      await prisma.periodontalEntry.upsert({
        where: { id: pe.id },
        update: {},
        create: {
          id: pe.id,
          patientId: pe.patientId,
          visitId: pe.visitId && migratedVisitIds.has(pe.visitId) ? pe.visitId : null,
          fdiNumber: pe.fdiNumber,
          probingDepths: pe.probingDepths,
          gingivalMargin: pe.gingivalMargin,
          bleedingOnProbing: toBool(pe.bleedingOnProbing),
          mobility: pe.mobility,
          furcation: pe.furcation,
          cal: pe.cal,
          notes: pe.notes,
          recordedAt: toDate(pe.recordedAt) ?? new Date(),
        },
      });
    }

    const migratedPlanIds = new Set();
    for (const tp of readAll("TreatmentPlan")) {
      if (!migratedPatientIds.has(tp.patientId) || !migratedUserIds.has(tp.dentistId)) continue;
      await prisma.treatmentPlan.upsert({
        where: { id: tp.id },
        update: {},
        create: {
          id: tp.id,
          patientId: tp.patientId,
          dentistId: tp.dentistId,
          title: tp.title,
          diagnosis: tp.diagnosis,
          affectedTeeth: tp.affectedTeeth,
          procedureName: tp.procedureName,
          priority: tp.priority,
          estimatedCostEtb: toDec(tp.estimatedCostEtb),
          sessionsPlanned: tp.sessionsPlanned,
          sessionsCompleted: tp.sessionsCompleted,
          status: tp.status,
          patientConsent: toBool(tp.patientConsent),
          consentSignedAt: toDate(tp.consentSignedAt),
          notes: tp.notes,
          createdAt: toDate(tp.createdAt) ?? new Date(),
          updatedAt: toDate(tp.updatedAt) ?? new Date(),
        },
      });
      migratedPlanIds.add(tp.id);
    }

    for (const rx of readAll("Prescription")) {
      if (!migratedPatientIds.has(rx.patientId) || !migratedUserIds.has(rx.prescriberId)) continue;
      await prisma.prescription.upsert({
        where: { id: rx.id },
        update: {},
        create: {
          id: rx.id,
          patientId: rx.patientId,
          visitId: rx.visitId && migratedVisitIds.has(rx.visitId) ? rx.visitId : null,
          prescriberId: rx.prescriberId,
          medication: rx.medication,
          dosage: rx.dosage,
          frequency: rx.frequency,
          duration: rx.duration,
          instructions: rx.instructions,
          notes: rx.notes,
          issuedAt: toDate(rx.issuedAt) ?? new Date(),
        },
      });
    }

    for (const doc of readAll("PatientDocument")) {
      if (!migratedPatientIds.has(doc.patientId)) continue;
      await prisma.patientDocument.upsert({
        where: { id: doc.id },
        update: {},
        create: {
          id: doc.id,
          patientId: doc.patientId,
          visitId: doc.visitId && migratedVisitIds.has(doc.visitId) ? doc.visitId : null,
          title: doc.title,
          category: doc.category,
          fileUrl: doc.fileUrl,
          mimeType: doc.mimeType,
          notes: doc.notes,
          uploadedAt: toDate(doc.uploadedAt) ?? new Date(),
        },
      });
    }

    // 8. Invoice, InvoiceItem, Payment
    const migratedInvoiceIds = new Set();
    for (const inv of readAll("Invoice")) {
      if (!migratedPatientIds.has(inv.patientId)) continue;
      await prisma.invoice.upsert({
        where: { id: inv.id },
        update: {},
        create: {
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          patientId: inv.patientId,
          treatmentPlanId:
            inv.treatmentPlanId && migratedPlanIds.has(inv.treatmentPlanId)
              ? inv.treatmentPlanId
              : null,
          subtotalEtb: toDec(inv.subtotalEtb),
          discountEtb: toDec(inv.discountEtb),
          discountReason: inv.discountReason,
          totalEtb: toDec(inv.totalEtb),
          paidEtb: toDec(inv.paidEtb),
          balanceEtb: toDec(inv.balanceEtb),
          status: inv.status,
          notes: inv.notes,
          issuedAt: toDate(inv.issuedAt) ?? new Date(),
          updatedAt: toDate(inv.updatedAt) ?? new Date(),
        },
      });
      migratedInvoiceIds.add(inv.id);
    }

    for (const it of readAll("InvoiceItem")) {
      if (!migratedInvoiceIds.has(it.invoiceId)) continue;
      await prisma.invoiceItem.upsert({
        where: { id: it.id },
        update: {},
        create: {
          id: it.id,
          invoiceId: it.invoiceId,
          description: it.description,
          toothRef: it.toothRef,
          quantity: it.quantity,
          unitPrice: toDec(it.unitPrice),
          lineTotal: toDec(it.lineTotal),
        },
      });
    }

    for (const pay of readAll("Payment")) {
      if (!migratedInvoiceIds.has(pay.invoiceId) || !migratedUserIds.has(pay.receivedById)) continue;
      await prisma.payment.upsert({
        where: { id: pay.id },
        update: {},
        create: {
          id: pay.id,
          receiptNumber: pay.receiptNumber,
          invoiceId: pay.invoiceId,
          amountEtb: toDec(pay.amountEtb),
          method: pay.method,
          referenceNumber: pay.referenceNumber,
          receivedById: pay.receivedById,
          isRefund: toBool(pay.isRefund),
          notes: pay.notes,
          paidAt: toDate(pay.paidAt) ?? new Date(),
        },
      });
    }

    // 9. Inventory, LabCase, ContactMessage, AuditEvent
    for (const item of readAll("InventoryItem")) {
      await prisma.inventoryItem.upsert({
        where: { id: item.id },
        update: {},
        create: {
          id: item.id,
          sku: item.sku,
          name: item.name,
          category: item.category,
          supplier: item.supplier,
          unit: item.unit,
          quantityOnHand: item.quantityOnHand,
          reorderLevel: item.reorderLevel,
          unitCostEtb: toDec(item.unitCostEtb),
          expiryDate: item.expiryDate,
          updatedAt: toDate(item.updatedAt) ?? new Date(),
        },
      });
    }

    for (const mv of readAll("InventoryMovement")) {
      await prisma.inventoryMovement.upsert({
        where: { id: mv.id },
        update: {},
        create: {
          id: mv.id,
          itemId: mv.itemId,
          type: mv.type,
          quantity: mv.quantity,
          reason: mv.reason,
          recordedAt: toDate(mv.recordedAt) ?? new Date(),
        },
      });
    }

    for (const lc of readAll("LabCase")) {
      if (!migratedPatientIds.has(lc.patientId) || !migratedUserIds.has(lc.dentistId)) continue;
      await prisma.labCase.upsert({
        where: { id: lc.id },
        update: {},
        create: {
          id: lc.id,
          patientId: lc.patientId,
          dentistId: lc.dentistId,
          procedure: lc.procedure,
          laboratoryName: lc.laboratoryName,
          submissionDate: lc.submissionDate,
          expectedDelivery: lc.expectedDelivery,
          status: lc.status,
          costEtb: toDec(lc.costEtb),
          notes: lc.notes,
          createdAt: toDate(lc.createdAt) ?? new Date(),
          updatedAt: toDate(lc.updatedAt) ?? new Date(),
        },
      });
    }

    for (const cm of readAll("ContactMessage")) {
      await prisma.contactMessage.upsert({
        where: { id: cm.id },
        update: {},
        create: {
          id: cm.id,
          name: cm.name,
          phone: cm.phone,
          email: cm.email,
          subject: cm.subject,
          message: cm.message,
          status: cm.status,
          createdAt: toDate(cm.createdAt) ?? new Date(),
        },
      });
    }

    for (const ae of readAll("AuditEvent")) {
      await prisma.auditEvent.upsert({
        where: { id: ae.id },
        update: {},
        create: {
          id: ae.id,
          actorId: ae.actorId && migratedUserIds.has(ae.actorId) ? ae.actorId : null,
          actorRole: ae.actorRole,
          action: ae.action,
          entityType: ae.entityType,
          entityId: ae.entityId,
          details: ae.details,
          createdAt: toDate(ae.createdAt) ?? new Date(),
        },
      });
    }

    console.log(
      `Migration completed successfully. Users migrated: ${migratedUserIds.size}, Patients migrated: ${migratedPatientIds.size}, Invoices migrated: ${migratedInvoiceIds.size}.`
    );
  } finally {
    sqlite.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("SQLite -> MySQL migration failed:", err);
  process.exit(1);
});

