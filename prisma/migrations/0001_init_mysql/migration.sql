-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'CLINIC_MANAGER', 'DENTIST', 'DENTAL_ASSISTANT', 'RECEPTIONIST', 'ACCOUNTANT', 'INVENTORY_MANAGER') NOT NULL,
    `specialty` VARCHAR(191) NULL,
    `licenseNo` VARCHAR(191) NULL,
    `bio` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `mustChangePassword` BOOLEAN NOT NULL DEFAULT true,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Chair` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `room` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `Chair_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Patient` (
    `id` VARCHAR(191) NOT NULL,
    `patientCode` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `dateOfBirth` VARCHAR(191) NULL,
    `gender` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `emergencyContactName` VARCHAR(191) NULL,
    `emergencyContactPhone` VARCHAR(191) NULL,
    `medicalHistory` TEXT NULL,
    `allergies` TEXT NULL,
    `currentMedications` TEXT NULL,
    `medicalAlerts` TEXT NULL,
    `dentalHistory` TEXT NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Patient_patientCode_key`(`patientCode`),
    INDEX `Patient_phone_idx`(`phone`),
    INDEX `Patient_fullName_idx`(`fullName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Appointment` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NULL,
    `guestName` VARCHAR(191) NULL,
    `guestPhone` VARCHAR(191) NULL,
    `guestEmail` VARCHAR(191) NULL,
    `dentistId` VARCHAR(191) NULL,
    `chairId` VARCHAR(191) NULL,
    `serviceSlug` VARCHAR(191) NOT NULL,
    `serviceName` VARCHAR(191) NOT NULL,
    `appointmentType` ENUM('CONSULTATION', 'TREATMENT', 'FOLLOW_UP', 'WALK_IN', 'EMERGENCY') NOT NULL DEFAULT 'CONSULTATION',
    `scheduledStart` DATETIME(3) NOT NULL,
    `scheduledEnd` DATETIME(3) NOT NULL,
    `status` ENUM('PENDING_REQUEST', 'CONFIRMED', 'CHECKED_IN', 'IN_CHAIR', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'WAITLIST') NOT NULL DEFAULT 'PENDING_REQUEST',
    `source` ENUM('PUBLIC_WEB', 'RECEPTION', 'WHATSAPP', 'PHONE') NOT NULL DEFAULT 'RECEPTION',
    `isWalkIn` BOOLEAN NOT NULL DEFAULT false,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Appointment_scheduledStart_idx`(`scheduledStart`),
    INDEX `Appointment_status_idx`(`status`),
    INDEX `Appointment_dentistId_scheduledStart_idx`(`dentistId`, `scheduledStart`),
    INDEX `Appointment_chairId_scheduledStart_idx`(`chairId`, `scheduledStart`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClinicalVisit` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `appointmentId` VARCHAR(191) NULL,
    `dentistId` VARCHAR(191) NOT NULL,
    `visitDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `chiefComplaint` TEXT NULL,
    `historyOfPresentIllness` TEXT NULL,
    `medicalHistoryReview` TEXT NULL,
    `clinicalExamination` TEXT NULL,
    `diagnosis` TEXT NULL,
    `treatmentPerformed` TEXT NULL,
    `clinicalNotes` TEXT NULL,
    `followUpInstructions` TEXT NULL,
    `status` ENUM('DRAFT', 'FINALIZED') NOT NULL DEFAULT 'DRAFT',
    `finalizedAt` DATETIME(3) NULL,
    `amendmentOfId` VARCHAR(191) NULL,
    `amendmentReason` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ClinicalVisit_appointmentId_key`(`appointmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ToothRecord` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `visitId` VARCHAR(191) NULL,
    `fdiNumber` INTEGER NOT NULL,
    `dentitionType` ENUM('PERMANENT', 'PRIMARY') NOT NULL DEFAULT 'PERMANENT',
    `surfaces` VARCHAR(191) NULL,
    `category` ENUM('EXISTING', 'PROPOSED', 'COMPLETED') NOT NULL,
    `condition` VARCHAR(191) NOT NULL,
    `procedureName` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ToothRecord_patientId_fdiNumber_idx`(`patientId`, `fdiNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PeriodontalEntry` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `visitId` VARCHAR(191) NULL,
    `fdiNumber` INTEGER NOT NULL,
    `probingDepths` VARCHAR(191) NOT NULL,
    `gingivalMargin` VARCHAR(191) NULL,
    `bleedingOnProbing` BOOLEAN NOT NULL DEFAULT false,
    `mobility` INTEGER NOT NULL DEFAULT 0,
    `furcation` VARCHAR(191) NULL,
    `cal` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TreatmentPlan` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `dentistId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `diagnosis` TEXT NULL,
    `affectedTeeth` VARCHAR(191) NULL,
    `procedureName` VARCHAR(191) NOT NULL,
    `priority` ENUM('URGENT', 'HIGH', 'ROUTINE', 'ELECTIVE') NOT NULL DEFAULT 'ROUTINE',
    `estimatedCostEtb` DECIMAL(12, 2) NOT NULL,
    `sessionsPlanned` INTEGER NOT NULL DEFAULT 1,
    `sessionsCompleted` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('PROPOSED', 'AWAITING_APPROVAL', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PROPOSED',
    `patientConsent` BOOLEAN NOT NULL DEFAULT false,
    `consentSignedAt` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Prescription` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `visitId` VARCHAR(191) NULL,
    `prescriberId` VARCHAR(191) NOT NULL,
    `medication` VARCHAR(191) NOT NULL,
    `dosage` VARCHAR(191) NOT NULL,
    `frequency` VARCHAR(191) NOT NULL,
    `duration` VARCHAR(191) NOT NULL,
    `instructions` TEXT NULL,
    `notes` TEXT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PatientDocument` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `visitId` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` ENUM('XRAY', 'INTRAORAL_PHOTO', 'CONSENT', 'LAB_RESULT', 'EXTERNAL_DOC') NOT NULL,
    `fileUrl` TEXT NOT NULL,
    `mimeType` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServiceCatalog` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `nameEn` VARCHAR(191) NOT NULL,
    `nameAm` VARCHAR(191) NOT NULL,
    `nameOm` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `defaultPriceEtb` DECIMAL(12, 2) NOT NULL,
    `defaultDurationMin` INTEGER NOT NULL DEFAULT 30,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `ServiceCatalog_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Invoice` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceNumber` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `treatmentPlanId` VARCHAR(191) NULL,
    `subtotalEtb` DECIMAL(12, 2) NOT NULL,
    `discountEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `discountReason` VARCHAR(191) NULL,
    `totalEtb` DECIMAL(12, 2) NOT NULL,
    `paidEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `balanceEtb` DECIMAL(12, 2) NOT NULL,
    `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'REFUNDED', 'VOID') NOT NULL DEFAULT 'UNPAID',
    `notes` TEXT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Invoice_invoiceNumber_key`(`invoiceNumber`),
    INDEX `Invoice_patientId_idx`(`patientId`),
    INDEX `Invoice_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InvoiceItem` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `toothRef` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unitPrice` DECIMAL(12, 2) NOT NULL,
    `lineTotal` DECIMAL(12, 2) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `receiptNumber` VARCHAR(191) NOT NULL,
    `invoiceId` VARCHAR(191) NOT NULL,
    `amountEtb` DECIMAL(12, 2) NOT NULL,
    `method` ENUM('CASH', 'TELEBIRR', 'CBE_BIRR', 'BANK_TRANSFER', 'POS_CARD') NOT NULL,
    `referenceNumber` VARCHAR(191) NULL,
    `receivedById` VARCHAR(191) NOT NULL,
    `isRefund` BOOLEAN NOT NULL DEFAULT false,
    `notes` TEXT NULL,
    `paidAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Payment_receiptNumber_key`(`receiptNumber`),
    INDEX `Payment_invoiceId_idx`(`invoiceId`),
    INDEX `Payment_paidAt_idx`(`paidAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryItem` (
    `id` VARCHAR(191) NOT NULL,
    `sku` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `supplier` VARCHAR(191) NULL,
    `unit` VARCHAR(191) NOT NULL,
    `quantityOnHand` INTEGER NOT NULL DEFAULT 0,
    `reorderLevel` INTEGER NOT NULL DEFAULT 5,
    `unitCostEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `expiryDate` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `InventoryItem_sku_key`(`sku`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryMovement` (
    `id` VARCHAR(191) NOT NULL,
    `itemId` VARCHAR(191) NOT NULL,
    `type` ENUM('RECEIVE', 'ISSUE', 'ADJUSTMENT') NOT NULL,
    `quantity` INTEGER NOT NULL,
    `reason` TEXT NULL,
    `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LabCase` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NOT NULL,
    `dentistId` VARCHAR(191) NOT NULL,
    `procedure` VARCHAR(191) NOT NULL,
    `laboratoryName` VARCHAR(191) NOT NULL,
    `submissionDate` VARCHAR(191) NOT NULL,
    `expectedDelivery` VARCHAR(191) NULL,
    `status` ENUM('ORDERED', 'IN_LAB', 'DELIVERED', 'FITTED', 'CANCELLED') NOT NULL DEFAULT 'ORDERED',
    `costEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ContactMessage` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `subject` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `status` ENUM('NEW', 'READ', 'REPLIED') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClinicSetting` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `clinicName` VARCHAR(191) NOT NULL DEFAULT 'Fenan Dental Clinic',
    `phone` VARCHAR(191) NOT NULL DEFAULT '+251 912 819 999',
    `email` VARCHAR(191) NOT NULL DEFAULT 'support@fenandentalclinic.com',
    `address` TEXT NOT NULL,
    `workingHours` TEXT NOT NULL,
    `defaultSlotMinutes` INTEGER NOT NULL DEFAULT 30,
    `paymentMethods` TEXT NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditEvent` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `actorRole` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityType` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `details` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditEvent_createdAt_idx`(`createdAt`),
    INDEX `AuditEvent_entityType_entityId_idx`(`entityType`, `entityId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_dentistId_fkey` FOREIGN KEY (`dentistId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_chairId_fkey` FOREIGN KEY (`chairId`) REFERENCES `Chair`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClinicalVisit` ADD CONSTRAINT `ClinicalVisit_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClinicalVisit` ADD CONSTRAINT `ClinicalVisit_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClinicalVisit` ADD CONSTRAINT `ClinicalVisit_dentistId_fkey` FOREIGN KEY (`dentistId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ToothRecord` ADD CONSTRAINT `ToothRecord_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ToothRecord` ADD CONSTRAINT `ToothRecord_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `ClinicalVisit`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PeriodontalEntry` ADD CONSTRAINT `PeriodontalEntry_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PeriodontalEntry` ADD CONSTRAINT `PeriodontalEntry_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `ClinicalVisit`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TreatmentPlan` ADD CONSTRAINT `TreatmentPlan_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TreatmentPlan` ADD CONSTRAINT `TreatmentPlan_dentistId_fkey` FOREIGN KEY (`dentistId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `ClinicalVisit`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_prescriberId_fkey` FOREIGN KEY (`prescriberId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PatientDocument` ADD CONSTRAINT `PatientDocument_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PatientDocument` ADD CONSTRAINT `PatientDocument_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `ClinicalVisit`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_treatmentPlanId_fkey` FOREIGN KEY (`treatmentPlanId`) REFERENCES `TreatmentPlan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InvoiceItem` ADD CONSTRAINT `InvoiceItem_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `Invoice`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_invoiceId_fkey` FOREIGN KEY (`invoiceId`) REFERENCES `Invoice`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_receivedById_fkey` FOREIGN KEY (`receivedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryMovement` ADD CONSTRAINT `InventoryMovement_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `InventoryItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCase` ADD CONSTRAINT `LabCase_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCase` ADD CONSTRAINT `LabCase_dentistId_fkey` FOREIGN KEY (`dentistId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditEvent` ADD CONSTRAINT `AuditEvent_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Database Integrity CHECK Constraints (MySQL 8.0.16+ / MariaDB 10.2.1+)
ALTER TABLE `Appointment` ADD CONSTRAINT `chk_appointment_time_range` CHECK (`scheduledEnd` > `scheduledStart`);
ALTER TABLE `TreatmentPlan` ADD CONSTRAINT `chk_treatment_cost_non_neg` CHECK (`estimatedCostEtb` >= 0);
ALTER TABLE `ServiceCatalog` ADD CONSTRAINT `chk_service_price_non_neg` CHECK (`defaultPriceEtb` >= 0);
ALTER TABLE `Invoice` ADD CONSTRAINT `chk_invoice_amounts` CHECK (`subtotalEtb` >= 0 AND `discountEtb` >= 0 AND `discountEtb` <= `subtotalEtb` AND `totalEtb` >= 0 AND `paidEtb` >= 0 AND `balanceEtb` >= 0);
ALTER TABLE `InvoiceItem` ADD CONSTRAINT `chk_invoice_item_amounts` CHECK (`quantity` > 0 AND `unitPrice` >= 0 AND `lineTotal` >= 0);
ALTER TABLE `Payment` ADD CONSTRAINT `chk_payment_positive` CHECK (`amountEtb` > 0);
ALTER TABLE `InventoryItem` ADD CONSTRAINT `chk_inventory_non_neg` CHECK (`quantityOnHand` >= 0 AND `unitCostEtb` >= 0);
ALTER TABLE `LabCase` ADD CONSTRAINT `chk_lab_cost_non_neg` CHECK (`costEtb` >= 0);