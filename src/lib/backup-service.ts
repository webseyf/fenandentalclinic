import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import JSZip from "jszip";
import { BackupTriggerType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const BACKUPS_DIR = path.join(process.cwd(), "storage", "backups");
const STORAGE_ROOT = path.join(process.cwd(), "storage");
const EXCLUDED_STORAGE_SUBDIRS = new Set(["backups", "logs"]);

async function collectStorageFiles(
  dir: string,
  relBase = ""
): Promise<{ relPath: string; fullPath: string }[]> {
  const results: { relPath: string; fullPath: string }[] = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const ent of entries) {
    if (relBase === "" && EXCLUDED_STORAGE_SUBDIRS.has(ent.name)) continue;
    if (ent.name === ".gitkeep") continue;
    const full = path.join(dir, ent.name);
    const rel = relBase ? `${relBase}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      results.push(...(await collectStorageFiles(full, rel)));
    } else if (ent.isFile()) {
      results.push({ relPath: rel, fullPath: full });
    }
  }
  return results;
}

function sqlEscape(val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "1" : "0";
  if (typeof val === "number" || typeof val === "bigint") return String(val);
  if (val instanceof Date) {
    return `'${val.toISOString().slice(0, 23).replace("T", " ")}'`;
  }
  if (typeof val === "object" && "toFixed" in val && typeof (val as { toFixed: unknown }).toFixed === "function") {
    return `'${String(val)}'`;
  }
  const s = String(val)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
  return `'${s}'`;
}

function buildSqlInsert(table: string, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const colList = cols.map((c) => `\`${c}\``).join(", ");
  const values = rows
    .map((r) => `(${cols.map((c) => sqlEscape(r[c])).join(", ")})`)
    .join(",\n  ");
  return `INSERT INTO \`${table}\` (${colList}) VALUES\n  ${values};\n`;
}

export async function exportDatabaseSnapshot() {
  const [
    clinicSetting,
    backupConfig,
    rolePermissionConfig,
    user,
    chair,
    serviceCategory,
    serviceCatalog,
    serviceDentist,
    servicePriceHistory,
    patient,
    appointment,
    clinicalVisit,
    toothRecord,
    periodontalEntry,
    treatmentPlan,
    prescription,
    patientDocument,
    communicationLog,
    invoice,
    invoiceItem,
    payment,
    expenseCategory,
    expense,
    dailyCashClosing,
    financialAuditLog,
    inventoryItem,
    inventoryMovement,
    dentalLaboratory,
    labCase,
    labCaseStatusHistory,
    labCaseAttachment,
    labCasePayment,
    contactMessage,
    patientFeedback,
    feedbackHistory,
    auditEvent,
    loginHistory,
  ] = await Promise.all([
    prisma.clinicSetting.findMany(),
    prisma.backupConfig.findMany(),
    prisma.rolePermissionConfig.findMany(),
    prisma.user.findMany(),
    prisma.chair.findMany(),
    prisma.serviceCategory.findMany(),
    prisma.serviceCatalog.findMany(),
    prisma.serviceDentist.findMany(),
    prisma.servicePriceHistory.findMany(),
    prisma.patient.findMany(),
    prisma.appointment.findMany(),
    prisma.clinicalVisit.findMany(),
    prisma.toothRecord.findMany(),
    prisma.periodontalEntry.findMany(),
    prisma.treatmentPlan.findMany(),
    prisma.prescription.findMany(),
    prisma.patientDocument.findMany(),
    prisma.communicationLog.findMany(),
    prisma.invoice.findMany(),
    prisma.invoiceItem.findMany(),
    prisma.payment.findMany(),
    prisma.expenseCategory.findMany(),
    prisma.expense.findMany(),
    prisma.dailyCashClosing.findMany(),
    prisma.financialAuditLog.findMany(),
    prisma.inventoryItem.findMany(),
    prisma.inventoryMovement.findMany(),
    prisma.dentalLaboratory.findMany(),
    prisma.labCase.findMany(),
    prisma.labCaseStatusHistory.findMany(),
    prisma.labCaseAttachment.findMany(),
    prisma.labCasePayment.findMany(),
    prisma.contactMessage.findMany(),
    prisma.patientFeedback.findMany(),
    prisma.feedbackHistory.findMany(),
    prisma.auditEvent.findMany(),
    prisma.loginHistory.findMany(),
  ]);

  const tables = {
    ClinicSetting: clinicSetting,
    BackupConfig: backupConfig,
    RolePermissionConfig: rolePermissionConfig,
    User: user,
    Chair: chair,
    ServiceCategory: serviceCategory,
    ServiceCatalog: serviceCatalog,
    ServiceDentist: serviceDentist,
    ServicePriceHistory: servicePriceHistory,
    Patient: patient,
    Appointment: appointment,
    ClinicalVisit: clinicalVisit,
    ToothRecord: toothRecord,
    PeriodontalEntry: periodontalEntry,
    TreatmentPlan: treatmentPlan,
    Prescription: prescription,
    PatientDocument: patientDocument,
    CommunicationLog: communicationLog,
    Invoice: invoice,
    InvoiceItem: invoiceItem,
    Payment: payment,
    ExpenseCategory: expenseCategory,
    Expense: expense,
    DailyCashClosing: dailyCashClosing,
    FinancialAuditLog: financialAuditLog,
    InventoryItem: inventoryItem,
    InventoryMovement: inventoryMovement,
    DentalLaboratory: dentalLaboratory,
    LabCase: labCase,
    LabCaseStatusHistory: labCaseStatusHistory,
    LabCaseAttachment: labCaseAttachment,
    LabCasePayment: labCasePayment,
    ContactMessage: contactMessage,
    PatientFeedback: patientFeedback,
    FeedbackHistory: feedbackHistory,
    AuditEvent: auditEvent,
    LoginHistory: loginHistory,
  };

  let totalRecords = 0;
  for (const rows of Object.values(tables)) {
    totalRecords += rows.length;
  }

  return { tables, totalRecords };
}

export async function createFullSystemBackup(params: {
  actorId?: string | null;
  triggerType?: BackupTriggerType;
  notes?: string | null;
}) {
  await fs.mkdir(BACKUPS_DIR, { recursive: true });
  const { tables, totalRecords } = await exportDatabaseSnapshot();
  const files = await collectStorageFiles(STORAGE_ROOT);

  const dbJsonStr = JSON.stringify(
    {
      schemaVersion: "2.0.0",
      exportedAt: new Date().toISOString(),
      tables,
    },
    null,
    2
  );
  const dbChecksum = crypto.createHash("sha256").update(dbJsonStr).digest("hex");

  let sqlDump = `-- Fenan Dental Clinic MySQL/MariaDB Logical Backup\n-- Exported at: ${new Date().toISOString()}\nSET FOREIGN_KEY_CHECKS = 0;\n\n`;
  for (const [tableName, rows] of Object.entries(tables)) {
    if (rows.length > 0) {
      sqlDump += `-- Table: ${tableName} (${rows.length} rows)\n`;
      sqlDump += buildSqlInsert(tableName, rows as unknown as Record<string, unknown>[]);
      sqlDump += "\n";
    }
  }
  sqlDump += "SET FOREIGN_KEY_CHECKS = 1;\n";

  const manifest = {
    app: "Fenan Dental Clinic Management System",
    schemaVersion: "2.0.0",
    createdAt: new Date().toISOString(),
    checksumSha256: dbChecksum,
    recordCount: totalRecords,
    fileCount: files.length,
    tableCounts: Object.fromEntries(
      Object.entries(tables).map(([k, v]) => [k, v.length])
    ),
  };

  const zip = new JSZip();
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  zip.file("database.json", dbJsonStr);
  zip.file("database.sql", sqlDump);

  for (const f of files) {
    const data = await fs.readFile(f.fullPath);
    zip.file(`files/${f.relPath}`, data);
  }

  const zipBuf = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const rand = crypto.randomBytes(2).toString("hex");
  const filename = `fenan-backup-${stamp}-${rand}.zip`;
  const fullPath = path.join(BACKUPS_DIR, filename);
  await fs.writeFile(fullPath, zipBuf);

  const zipSha256 = crypto.createHash("sha256").update(zipBuf).digest("hex");

  const record = await prisma.systemBackup.create({
    data: {
      filename,
      sizeBytes: BigInt(zipBuf.length),
      status: "COMPLETED",
      triggerType: params.triggerType || "MANUAL",
      checksumSha256: zipSha256,
      includesFiles: true,
      recordCount: totalRecords,
      fileCount: files.length,
      createdById: params.actorId ?? null,
      notes: params.notes ?? null,
    },
  });

  // Retention cleanup
  const config = await prisma.backupConfig.findUnique({ where: { id: "default" } });
  const keepCount = config?.retentionCount ?? 10;
  if (keepCount > 0) {
    const allBackups = await prisma.systemBackup.findMany({
      orderBy: { createdAt: "desc" },
    });
    const toDelete = allBackups.slice(keepCount);
    for (const old of toDelete) {
      try {
        await fs.unlink(path.join(BACKUPS_DIR, path.basename(old.filename)));
      } catch {
        // file already gone
      }
      await prisma.systemBackup.delete({ where: { id: old.id } }).catch(() => {});
    }
  }

  return {
    backup: {
      ...record,
      sizeBytes: Number(record.sizeBytes),
    },
    fullPath,
    manifest,
  };
}

export async function inspectBackupArchive(zipBuffer: Buffer) {
  const zip = await JSZip.loadAsync(zipBuffer);
  const manifestEntry = zip.file("manifest.json");
  const dbEntry = zip.file("database.json");
  if (!manifestEntry || !dbEntry) {
    throw new Error("INVALID_BACKUP_STRUCTURE");
  }
  const manifestRaw = await manifestEntry.async("string");
  const dbRaw = await dbEntry.async("string");
  const manifest = JSON.parse(manifestRaw) as {
    schemaVersion?: string;
    checksumSha256?: string;
    recordCount?: number;
    fileCount?: number;
    createdAt?: string;
    tableCounts?: Record<string, number>;
  };

  const actualChecksum = crypto.createHash("sha256").update(dbRaw).digest("hex");
  if (manifest.checksumSha256 && manifest.checksumSha256 !== actualChecksum) {
    throw new Error("CHECKSUM_MISMATCH");
  }

  const dbData = JSON.parse(dbRaw) as {
    schemaVersion?: string;
    tables: Record<string, Record<string, unknown>[]>;
  };
  if (!dbData.tables || !dbData.tables.User || !dbData.tables.ClinicSetting) {
    throw new Error("INCOMPATIBLE_BACKUP_DATA");
  }

  const fileEntries = Object.keys(zip.files).filter(
    (k) => k.startsWith("files/") && !zip.files[k].dir
  );

  return { zip, manifest, dbData, fileEntries };
}

export async function restoreFullSystemBackup(params: {
  zipBuffer: Buffer;
  backupFilename: string;
  actorId?: string | null;
}) {
  const { zip, dbData, fileEntries } = await inspectBackupArchive(params.zipBuffer);

  // 1. Mandatory pre-restore safety backup
  const safety = await createFullSystemBackup({
    actorId: params.actorId,
    triggerType: "PRE_RESTORE",
    notes: `Safety snapshot before restoring ${params.backupFilename}`,
  });

  const t = dbData.tables;
  let recordsRestored = 0;

  // 2. Transactional database restore in dependency order
  await prisma.$transaction(async (tx) => {
    // Delete in reverse dependency order
    await tx.feedbackHistory.deleteMany();
    await tx.patientFeedback.deleteMany();
    await tx.contactMessage.deleteMany();
    await tx.labCasePayment.deleteMany();
    await tx.labCaseAttachment.deleteMany();
    await tx.labCaseStatusHistory.deleteMany();
    await tx.labCase.deleteMany();
    await tx.dentalLaboratory.deleteMany();
    await tx.inventoryMovement.deleteMany();
    await tx.inventoryItem.deleteMany();
    await tx.financialAuditLog.deleteMany();
    await tx.dailyCashClosing.deleteMany();
    await tx.expense.deleteMany();
    await tx.expenseCategory.deleteMany();
    await tx.payment.deleteMany();
    await tx.invoiceItem.deleteMany();
    await tx.invoice.deleteMany();
    await tx.communicationLog.deleteMany();
    await tx.patientDocument.deleteMany();
    await tx.prescription.deleteMany();
    await tx.treatmentPlan.deleteMany();
    await tx.periodontalEntry.deleteMany();
    await tx.toothRecord.deleteMany();
    await tx.clinicalVisit.deleteMany();
    await tx.appointment.deleteMany();
    await tx.patient.deleteMany();
    await tx.servicePriceHistory.deleteMany();
    await tx.serviceDentist.deleteMany();
    await tx.serviceCatalog.deleteMany();
    await tx.serviceCategory.deleteMany();
    await tx.chair.deleteMany();
    await tx.loginHistory.deleteMany();
    await tx.auditEvent.deleteMany();
    await tx.rolePermissionConfig.deleteMany();
    await tx.user.deleteMany();
    await tx.clinicSetting.deleteMany();

    const insertBatch = async (
      name: string,
      fn: (data: never[]) => Promise<{ count: number }>
    ) => {
      const rows = t[name];
      if (Array.isArray(rows) && rows.length > 0) {
        const res = await fn(rows as never[]);
        recordsRestored += res.count;
      }
    };

    await insertBatch("ClinicSetting", (d) => tx.clinicSetting.createMany({ data: d }));
    await insertBatch("RolePermissionConfig", (d) => tx.rolePermissionConfig.createMany({ data: d }));
    await insertBatch("User", (d) => tx.user.createMany({ data: d }));
    await insertBatch("Chair", (d) => tx.chair.createMany({ data: d }));

    // ServiceCategory may have parentId -> insert parents first, then children
    const cats = (t["ServiceCategory"] || []) as Record<string, unknown>[];
    const rootCats = cats.filter((c) => !c.parentId);
    const childCats = cats.filter((c) => Boolean(c.parentId));
    if (rootCats.length > 0) {
      const r = await tx.serviceCategory.createMany({ data: rootCats as never[] });
      recordsRestored += r.count;
    }
    if (childCats.length > 0) {
      const r = await tx.serviceCategory.createMany({ data: childCats as never[] });
      recordsRestored += r.count;
    }

    await insertBatch("ServiceCatalog", (d) => tx.serviceCatalog.createMany({ data: d }));
    await insertBatch("ServiceDentist", (d) => tx.serviceDentist.createMany({ data: d }));
    await insertBatch("ServicePriceHistory", (d) => tx.servicePriceHistory.createMany({ data: d }));
    await insertBatch("Patient", (d) => tx.patient.createMany({ data: d }));
    await insertBatch("Appointment", (d) => tx.appointment.createMany({ data: d }));
    await insertBatch("ClinicalVisit", (d) => tx.clinicalVisit.createMany({ data: d }));
    await insertBatch("ToothRecord", (d) => tx.toothRecord.createMany({ data: d }));
    await insertBatch("PeriodontalEntry", (d) => tx.periodontalEntry.createMany({ data: d }));
    await insertBatch("TreatmentPlan", (d) => tx.treatmentPlan.createMany({ data: d }));
    await insertBatch("Prescription", (d) => tx.prescription.createMany({ data: d }));
    await insertBatch("PatientDocument", (d) => tx.patientDocument.createMany({ data: d }));
    await insertBatch("CommunicationLog", (d) => tx.communicationLog.createMany({ data: d }));
    await insertBatch("Invoice", (d) => tx.invoice.createMany({ data: d }));
    await insertBatch("InvoiceItem", (d) => tx.invoiceItem.createMany({ data: d }));
    await insertBatch("Payment", (d) => tx.payment.createMany({ data: d }));
    await insertBatch("ExpenseCategory", (d) => tx.expenseCategory.createMany({ data: d }));
    await insertBatch("Expense", (d) => tx.expense.createMany({ data: d }));
    await insertBatch("DailyCashClosing", (d) => tx.dailyCashClosing.createMany({ data: d }));
    await insertBatch("FinancialAuditLog", (d) => tx.financialAuditLog.createMany({ data: d }));
    await insertBatch("InventoryItem", (d) => tx.inventoryItem.createMany({ data: d }));
    await insertBatch("InventoryMovement", (d) => tx.inventoryMovement.createMany({ data: d }));
    await insertBatch("DentalLaboratory", (d) => tx.dentalLaboratory.createMany({ data: d }));
    await insertBatch("LabCase", (d) => tx.labCase.createMany({ data: d }));
    await insertBatch("LabCaseStatusHistory", (d) => tx.labCaseStatusHistory.createMany({ data: d }));
    await insertBatch("LabCaseAttachment", (d) => tx.labCaseAttachment.createMany({ data: d }));
    await insertBatch("LabCasePayment", (d) => tx.labCasePayment.createMany({ data: d }));
    await insertBatch("ContactMessage", (d) => tx.contactMessage.createMany({ data: d }));
    await insertBatch("PatientFeedback", (d) => tx.patientFeedback.createMany({ data: d }));
    await insertBatch("FeedbackHistory", (d) => tx.feedbackHistory.createMany({ data: d }));
    await insertBatch("AuditEvent", (d) => tx.auditEvent.createMany({ data: d }));
    await insertBatch("LoginHistory", (d) => tx.loginHistory.createMany({ data: d }));
  }, { timeout: 60000 });

  // 3. Restore storage files safely (outside backups/ and logs/)
  let filesRestored = 0;
  for (const zipKey of fileEntries) {
    const rel = zipKey.slice("files/".length);
    if (!rel || rel.includes("..")) continue;
    const topDir = rel.split("/")[0];
    if (EXCLUDED_STORAGE_SUBDIRS.has(topDir)) continue;
    const destPath = path.resolve(STORAGE_ROOT, rel);
    if (!destPath.startsWith(path.resolve(STORAGE_ROOT))) continue;
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    const buf = await zip.files[zipKey].async("nodebuffer");
    await fs.writeFile(destPath, buf);
    filesRestored += 1;
  }

  await prisma.backupRestoreLog.create({
    data: {
      backupFilename: params.backupFilename,
      safetyBackupFilename: safety.backup.filename,
      status: "SUCCESS",
      recordsRestored,
      filesRestored,
      restoredById: params.actorId ?? null,
    },
  });

  return {
    recordsRestored,
    filesRestored,
    safetyBackupFilename: safety.backup.filename,
  };
}

