-- AlterTable
ALTER TABLE `Appointment` ADD COLUMN `bookingRef` VARCHAR(191) NULL,
    ADD COLUMN `cancellationReason` TEXT NULL,
    ADD COLUMN `rescheduledFromId` VARCHAR(191) NULL,
    ADD COLUMN `serviceId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `AuditEvent` ADD COLUMN `ipAddress` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Chair` ADD COLUMN `notes` TEXT NULL;

-- AlterTable
ALTER TABLE `ClinicSetting` ADD COLUMN `allowSameDayBooking` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `autoConfirmOnlineBookings` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `bookingWindowDays` INTEGER NOT NULL DEFAULT 30,
    ADD COLUMN `cancellationNoticeHours` INTEGER NOT NULL DEFAULT 24,
    ADD COLUMN `currency` VARCHAR(191) NOT NULL DEFAULT 'ETB',
    ADD COLUMN `feedbackEnabled` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `invoicePrefix` VARCHAR(191) NOT NULL DEFAULT 'INV',
    ADD COLUMN `logoUrl` TEXT NULL,
    ADD COLUMN `maxLoginAttempts` INTEGER NOT NULL DEFAULT 5,
    ADD COLUMN `maxStaffDiscountPercent` DECIMAL(5, 2) NOT NULL DEFAULT 15,
    ADD COLUMN `minPasswordLength` INTEGER NOT NULL DEFAULT 10,
    ADD COLUMN `notifyOnDelayedLab` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyOnFeedback` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyOnLowStock` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyOnOnlineBooking` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `onlineBookingEnabled` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `publicAnnouncement` TEXT NULL,
    ADD COLUMN `receiptFooterText` TEXT NULL,
    ADD COLUMN `receiptPrefix` VARCHAR(191) NOT NULL DEFAULT 'RCP',
    ADD COLUMN `reminderLeadHours` INTEGER NOT NULL DEFAULT 24,
    ADD COLUMN `requireApprovalForExpenses` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `requireApprovalForRefunds` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `sessionTimeoutHours` INTEGER NOT NULL DEFAULT 12,
    ADD COLUMN `showTestimonialsOnHome` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `tagline` VARCHAR(191) NOT NULL DEFAULT 'Patient-centered dental care.',
    ADD COLUMN `taxLabel` VARCHAR(191) NULL,
    ADD COLUMN `taxRatePercent` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `timezone` VARCHAR(191) NOT NULL DEFAULT 'Africa/Addis_Ababa',
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `websiteUrl` VARCHAR(191) NOT NULL DEFAULT 'https://fenandentalclinic.com',
    ADD COLUMN `workingHoursJson` LONGTEXT NULL;

-- AlterTable
ALTER TABLE `Invoice` ADD COLUMN `createdById` VARCHAR(191) NULL,
    ADD COLUMN `dentistId` VARCHAR(191) NULL,
    ADD COLUMN `finalizedAt` DATETIME(3) NULL,
    ADD COLUMN `taxEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `voidReason` TEXT NULL,
    ADD COLUMN `voidedAt` DATETIME(3) NULL,
    MODIFY `status` ENUM('DRAFT', 'UNPAID', 'PARTIAL', 'PAID', 'REFUNDED', 'VOID') NOT NULL DEFAULT 'UNPAID';

-- AlterTable
ALTER TABLE `InvoiceItem` ADD COLUMN `serviceId` VARCHAR(191) NULL;

-- Safe data-preserving upgrade for LabCase
ALTER TABLE `LabCase` DROP CONSTRAINT `chk_lab_cost_non_neg`;

ALTER TABLE `LabCase`
    ADD COLUMN `actualCostEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `caseNumber` VARCHAR(191) NULL,
    ADD COLUMN `caseType` ENUM('CROWN', 'BRIDGE', 'DENTURE', 'PARTIAL_DENTURE', 'IMPLANT_RESTORATION', 'VENEER', 'ORTHODONTIC_APPLIANCE', 'OTHER') NOT NULL DEFAULT 'CROWN',
    ADD COLUMN `clinicalInstructions` TEXT NULL,
    ADD COLUMN `completedAt` DATETIME(3) NULL,
    ADD COLUMN `estimatedCostEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `laboratoryId` VARCHAR(191) NULL,
    ADD COLUMN `laboratoryNotes` TEXT NULL,
    ADD COLUMN `paidEtb` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `paymentStatus` ENUM('UNPAID', 'PARTIAL', 'PAID') NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN `priority` ENUM('NORMAL', 'URGENT', 'RUSH') NOT NULL DEFAULT 'NORMAL',
    ADD COLUMN `shade` VARCHAR(191) NULL,
    ADD COLUMN `teeth` VARCHAR(191) NULL,
    MODIFY `status` ENUM('ORDERED', 'IN_LAB', 'DELIVERED', 'FITTED', 'CREATED', 'AWAITING_LAB_ASSIGNMENT', 'SENT_TO_LAB', 'IN_PROGRESS', 'QUALITY_REVIEW', 'READY_FOR_DELIVERY', 'RECEIVED_BY_CLINIC', 'READY_FOR_FITTING', 'FITTED_COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'CREATED';

UPDATE `LabCase`
SET `caseNumber` = CONCAT('LAB-MIG-', UPPER(LEFT(`id`, 8))),
    `estimatedCostEtb` = `costEtb`,
    `actualCostEtb` = `costEtb`,
    `status` = CASE `status`
      WHEN 'ORDERED' THEN 'CREATED'
      WHEN 'IN_LAB' THEN 'IN_PROGRESS'
      WHEN 'DELIVERED' THEN 'RECEIVED_BY_CLINIC'
      WHEN 'FITTED' THEN 'FITTED_COMPLETED'
      ELSE `status`
    END;

ALTER TABLE `LabCase`
    DROP COLUMN `costEtb`,
    MODIFY `caseNumber` VARCHAR(191) NOT NULL,
    MODIFY `status` ENUM('CREATED', 'AWAITING_LAB_ASSIGNMENT', 'SENT_TO_LAB', 'IN_PROGRESS', 'QUALITY_REVIEW', 'READY_FOR_DELIVERY', 'RECEIVED_BY_CLINIC', 'READY_FOR_FITTING', 'FITTED_COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'CREATED';

-- AlterTable
ALTER TABLE `Payment` ADD COLUMN `idempotencyKey` VARCHAR(191) NULL,
    ADD COLUMN `isReversal` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `isReversed` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `reversedPaymentId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `ServiceCatalog` ADD COLUMN `categoryId` VARCHAR(191) NULL,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `descriptionAm` TEXT NULL,
    ADD COLUMN `descriptionEn` TEXT NULL,
    ADD COLUMN `descriptionOm` TEXT NULL,
    ADD COLUMN `isArchived` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `isAvailableOnline` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- AlterTable
ALTER TABLE `User` ADD COLUMN `isAvailableOnline` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `isDentist` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `passwordChangedAt` DATETIME(3) NULL,
    ADD COLUMN `profilePhotoUrl` TEXT NULL,
    ADD COLUMN `qualifications` TEXT NULL,
    ADD COLUMN `staffCategory` VARCHAR(191) NULL,
    ADD COLUMN `title` VARCHAR(191) NULL,
    ADD COLUMN `tokenVersion` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `workingHoursJson` TEXT NULL,
    MODIFY `role` ENUM('SUPER_ADMIN', 'CLINIC_MANAGER', 'DENTIST', 'DENTAL_ASSISTANT', 'RECEPTIONIST', 'ACCOUNTANT', 'INVENTORY_MANAGER', 'LAB_STAFF') NOT NULL;

UPDATE `User` SET `isDentist` = true WHERE `role` IN ('DENTIST', 'SUPER_ADMIN');

-- CreateTable
CREATE TABLE `RolePermissionConfig` (
    `id` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'CLINIC_MANAGER', 'DENTIST', 'DENTAL_ASSISTANT', 'RECEPTIONIST', 'ACCOUNTANT', 'INVENTORY_MANAGER', 'LAB_STAFF') NOT NULL,
    `permissionsJson` TEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `RolePermissionConfig_role_key`(`role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoginHistory` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `success` BOOLEAN NOT NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` TEXT NULL,
    `reason` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LoginHistory_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `LoginHistory_email_createdAt_idx`(`email`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServiceCategory` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `nameEn` VARCHAR(191) NOT NULL,
    `nameAm` VARCHAR(191) NULL,
    `nameOm` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `parentId` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ServiceCategory_slug_key`(`slug`),
    INDEX `ServiceCategory_parentId_idx`(`parentId`),
    INDEX `ServiceCategory_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServiceDentist` (
    `serviceId` VARCHAR(191) NOT NULL,
    `dentistId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`serviceId`, `dentistId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServicePriceHistory` (
    `id` VARCHAR(191) NOT NULL,
    `serviceId` VARCHAR(191) NOT NULL,
    `previousPriceEtb` DECIMAL(12, 2) NOT NULL,
    `newPriceEtb` DECIMAL(12, 2) NOT NULL,
    `previousDurationMin` INTEGER NULL,
    `newDurationMin` INTEGER NULL,
    `reason` VARCHAR(191) NULL,
    `changedById` VARCHAR(191) NULL,
    `changedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ServicePriceHistory_serviceId_changedAt_idx`(`serviceId`, `changedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CommunicationLog` (
    `id` VARCHAR(191) NOT NULL,
    `patientId` VARCHAR(191) NULL,
    `appointmentId` VARCHAR(191) NULL,
    `channel` ENUM('WHATSAPP', 'SMS', 'EMAIL', 'PHONE') NOT NULL DEFAULT 'WHATSAPP',
    `recipient` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'LOGGED',
    `sentById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CommunicationLog_patientId_createdAt_idx`(`patientId`, `createdAt`),
    INDEX `CommunicationLog_appointmentId_idx`(`appointmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExpenseCategory` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ExpenseCategory_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Expense` (
    `id` VARCHAR(191) NOT NULL,
    `expenseNumber` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `amountEtb` DECIMAL(12, 2) NOT NULL,
    `method` ENUM('CASH', 'TELEBIRR', 'CBE_BIRR', 'BANK_TRANSFER', 'POS_CARD') NOT NULL DEFAULT 'CASH',
    `expenseDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `supplierOrRecipient` VARCHAR(191) NULL,
    `referenceNumber` VARCHAR(191) NULL,
    `attachmentKey` VARCHAR(191) NULL,
    `attachmentMime` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'APPROVED',
    `recordedById` VARCHAR(191) NOT NULL,
    `approvedById` VARCHAR(191) NULL,
    `approvedAt` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Expense_expenseNumber_key`(`expenseNumber`),
    INDEX `Expense_expenseDate_idx`(`expenseDate`),
    INDEX `Expense_categoryId_idx`(`categoryId`),
    INDEX `Expense_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DailyCashClosing` (
    `id` VARCHAR(191) NOT NULL,
    `closingNumber` VARCHAR(191) NOT NULL,
    `closingDate` VARCHAR(191) NOT NULL,
    `openingBalanceEtb` DECIMAL(12, 2) NOT NULL,
    `cashReceiptsEtb` DECIMAL(12, 2) NOT NULL,
    `cashRefundsEtb` DECIMAL(12, 2) NOT NULL,
    `cashExpensesEtb` DECIMAL(12, 2) NOT NULL,
    `expectedClosingEtb` DECIMAL(12, 2) NOT NULL,
    `actualCountedEtb` DECIMAL(12, 2) NOT NULL,
    `varianceEtb` DECIMAL(12, 2) NOT NULL,
    `notes` TEXT NULL,
    `closedById` VARCHAR(191) NOT NULL,
    `closedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `DailyCashClosing_closingNumber_key`(`closingNumber`),
    INDEX `DailyCashClosing_closingDate_idx`(`closingDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FinancialAuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `actorRole` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityType` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NOT NULL,
    `referenceNumber` VARCHAR(191) NULL,
    `amountEtb` DECIMAL(12, 2) NULL,
    `previousValue` TEXT NULL,
    `newValue` TEXT NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FinancialAuditLog_createdAt_idx`(`createdAt`),
    INDEX `FinancialAuditLog_entityType_entityId_idx`(`entityType`, `entityId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DentalLaboratory` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `contactPerson` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `specialties` TEXT NULL,
    `defaultTurnaroundDays` INTEGER NOT NULL DEFAULT 5,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `DentalLaboratory_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LabCaseStatusHistory` (
    `id` VARCHAR(191) NOT NULL,
    `labCaseId` VARCHAR(191) NOT NULL,
    `fromStatus` ENUM('CREATED', 'AWAITING_LAB_ASSIGNMENT', 'SENT_TO_LAB', 'IN_PROGRESS', 'QUALITY_REVIEW', 'READY_FOR_DELIVERY', 'RECEIVED_BY_CLINIC', 'READY_FOR_FITTING', 'FITTED_COMPLETED', 'CANCELLED') NULL,
    `toStatus` ENUM('CREATED', 'AWAITING_LAB_ASSIGNMENT', 'SENT_TO_LAB', 'IN_PROGRESS', 'QUALITY_REVIEW', 'READY_FOR_DELIVERY', 'RECEIVED_BY_CLINIC', 'READY_FOR_FITTING', 'FITTED_COMPLETED', 'CANCELLED') NOT NULL,
    `changedById` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `changedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LabCaseStatusHistory_labCaseId_changedAt_idx`(`labCaseId`, `changedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LabCaseAttachment` (
    `id` VARCHAR(191) NOT NULL,
    `labCaseId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `attachmentType` VARCHAR(191) NOT NULL DEFAULT 'OTHER',
    `fileKey` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LabCaseAttachment_labCaseId_idx`(`labCaseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LabCasePayment` (
    `id` VARCHAR(191) NOT NULL,
    `labCaseId` VARCHAR(191) NOT NULL,
    `amountEtb` DECIMAL(12, 2) NOT NULL,
    `method` ENUM('CASH', 'TELEBIRR', 'CBE_BIRR', 'BANK_TRANSFER', 'POS_CARD') NOT NULL DEFAULT 'BANK_TRANSFER',
    `referenceNumber` VARCHAR(191) NULL,
    `expenseId` VARCHAR(191) NULL,
    `paidById` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `paidAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LabCasePayment_labCaseId_idx`(`labCaseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PatientFeedback` (
    `id` VARCHAR(191) NOT NULL,
    `rating` INTEGER NOT NULL,
    `message` TEXT NOT NULL,
    `patientName` VARCHAR(191) NULL,
    `contactPhone` VARCHAR(191) NULL,
    `contactEmail` VARCHAR(191) NULL,
    `serviceSlug` VARCHAR(191) NULL,
    `visitReference` VARCHAR(191) NULL,
    `category` VARCHAR(191) NULL,
    `status` ENUM('NEW', 'UNDER_REVIEW', 'RESOLVED', 'APPROVED_FOR_PUBLICATION', 'REJECTED', 'PUBLISHED') NOT NULL DEFAULT 'NEW',
    `internalNotes` TEXT NULL,
    `resolutionNotes` TEXT NULL,
    `displayName` VARCHAR(191) NULL,
    `isAnonymous` BOOLEAN NOT NULL DEFAULT false,
    `submissionHash` VARCHAR(191) NULL,
    `reviewedById` VARCHAR(191) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PatientFeedback_submissionHash_key`(`submissionHash`),
    INDEX `PatientFeedback_status_publishedAt_idx`(`status`, `publishedAt`),
    INDEX `PatientFeedback_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FeedbackHistory` (
    `id` VARCHAR(191) NOT NULL,
    `feedbackId` VARCHAR(191) NOT NULL,
    `fromStatus` ENUM('NEW', 'UNDER_REVIEW', 'RESOLVED', 'APPROVED_FOR_PUBLICATION', 'REJECTED', 'PUBLISHED') NULL,
    `toStatus` ENUM('NEW', 'UNDER_REVIEW', 'RESOLVED', 'APPROVED_FOR_PUBLICATION', 'REJECTED', 'PUBLISHED') NOT NULL,
    `note` TEXT NULL,
    `actorId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FeedbackHistory_feedbackId_createdAt_idx`(`feedbackId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SystemBackup` (
    `id` VARCHAR(191) NOT NULL,
    `filename` VARCHAR(191) NOT NULL,
    `sizeBytes` BIGINT NOT NULL,
    `status` ENUM('IN_PROGRESS', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'COMPLETED',
    `triggerType` ENUM('MANUAL', 'SCHEDULED', 'PRE_RESTORE') NOT NULL DEFAULT 'MANUAL',
    `checksumSha256` VARCHAR(191) NOT NULL,
    `includesFiles` BOOLEAN NOT NULL DEFAULT true,
    `recordCount` INTEGER NOT NULL DEFAULT 0,
    `fileCount` INTEGER NOT NULL DEFAULT 0,
    `gdriveStatus` ENUM('NOT_UPLOADED', 'UPLOADING', 'UPLOADED', 'FAILED') NOT NULL DEFAULT 'NOT_UPLOADED',
    `gdriveFileId` VARCHAR(191) NULL,
    `gdriveError` TEXT NULL,
    `gdriveUploadedAt` DATETIME(3) NULL,
    `createdById` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `SystemBackup_filename_key`(`filename`),
    INDEX `SystemBackup_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BackupConfig` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `autoBackupEnabled` BOOLEAN NOT NULL DEFAULT false,
    `frequency` VARCHAR(191) NOT NULL DEFAULT 'DAILY',
    `retentionCount` INTEGER NOT NULL DEFAULT 10,
    `autoUploadGdrive` BOOLEAN NOT NULL DEFAULT false,
    `lastRunAt` DATETIME(3) NULL,
    `nextRunAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GoogleDriveConfig` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `isConnected` BOOLEAN NOT NULL DEFAULT false,
    `accountEmail` VARCHAR(191) NULL,
    `encryptedTokens` TEXT NULL,
    `folderId` VARCHAR(191) NULL,
    `folderName` VARCHAR(191) NULL,
    `connectedAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BackupRestoreLog` (
    `id` VARCHAR(191) NOT NULL,
    `backupFilename` VARCHAR(191) NOT NULL,
    `safetyBackupFilename` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL,
    `recordsRestored` INTEGER NOT NULL DEFAULT 0,
    `filesRestored` INTEGER NOT NULL DEFAULT 0,
    `restoredById` VARCHAR(191) NULL,
    `errorMessage` TEXT NULL,
    `restoredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Appointment_bookingRef_key` ON `Appointment`(`bookingRef`);

-- CreateIndex
CREATE INDEX `Invoice_dentistId_idx` ON `Invoice`(`dentistId`);

-- CreateIndex
CREATE INDEX `Invoice_issuedAt_idx` ON `Invoice`(`issuedAt`);

-- CreateIndex
CREATE UNIQUE INDEX `LabCase_caseNumber_key` ON `LabCase`(`caseNumber`);

-- CreateIndex
CREATE INDEX `LabCase_status_idx` ON `LabCase`(`status`);

-- CreateIndex
CREATE INDEX `LabCase_laboratoryId_idx` ON `LabCase`(`laboratoryId`);

-- CreateIndex
CREATE UNIQUE INDEX `Payment_idempotencyKey_key` ON `Payment`(`idempotencyKey`);

-- CreateIndex
CREATE INDEX `Payment_method_paidAt_idx` ON `Payment`(`method`, `paidAt`);

-- CreateIndex
CREATE INDEX `ServiceCatalog_categoryId_idx` ON `ServiceCatalog`(`categoryId`);

-- CreateIndex
CREATE INDEX `ServiceCatalog_isActive_isArchived_idx` ON `ServiceCatalog`(`isActive`, `isArchived`);

-- CreateIndex
CREATE INDEX `User_role_isActive_idx` ON `User`(`role`, `isActive`);

-- CreateIndex
CREATE INDEX `User_isDentist_isActive_idx` ON `User`(`isDentist`, `isActive`);

-- AddForeignKey
ALTER TABLE `LoginHistory` ADD CONSTRAINT `LoginHistory_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceCategory` ADD CONSTRAINT `ServiceCategory_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `ServiceCategory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceCatalog` ADD CONSTRAINT `ServiceCatalog_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `ServiceCategory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceDentist` ADD CONSTRAINT `ServiceDentist_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `ServiceCatalog`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceDentist` ADD CONSTRAINT `ServiceDentist_dentistId_fkey` FOREIGN KEY (`dentistId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServicePriceHistory` ADD CONSTRAINT `ServicePriceHistory_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `ServiceCatalog`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServicePriceHistory` ADD CONSTRAINT `ServicePriceHistory_changedById_fkey` FOREIGN KEY (`changedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `ServiceCatalog`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CommunicationLog` ADD CONSTRAINT `CommunicationLog_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CommunicationLog` ADD CONSTRAINT `CommunicationLog_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CommunicationLog` ADD CONSTRAINT `CommunicationLog_sentById_fkey` FOREIGN KEY (`sentById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_dentistId_fkey` FOREIGN KEY (`dentistId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InvoiceItem` ADD CONSTRAINT `InvoiceItem_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `ServiceCatalog`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Expense` ADD CONSTRAINT `Expense_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `ExpenseCategory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Expense` ADD CONSTRAINT `Expense_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Expense` ADD CONSTRAINT `Expense_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DailyCashClosing` ADD CONSTRAINT `DailyCashClosing_closedById_fkey` FOREIGN KEY (`closedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCase` ADD CONSTRAINT `LabCase_laboratoryId_fkey` FOREIGN KEY (`laboratoryId`) REFERENCES `DentalLaboratory`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCaseStatusHistory` ADD CONSTRAINT `LabCaseStatusHistory_labCaseId_fkey` FOREIGN KEY (`labCaseId`) REFERENCES `LabCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCaseStatusHistory` ADD CONSTRAINT `LabCaseStatusHistory_changedById_fkey` FOREIGN KEY (`changedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCaseAttachment` ADD CONSTRAINT `LabCaseAttachment_labCaseId_fkey` FOREIGN KEY (`labCaseId`) REFERENCES `LabCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCasePayment` ADD CONSTRAINT `LabCasePayment_labCaseId_fkey` FOREIGN KEY (`labCaseId`) REFERENCES `LabCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LabCasePayment` ADD CONSTRAINT `LabCasePayment_paidById_fkey` FOREIGN KEY (`paidById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PatientFeedback` ADD CONSTRAINT `PatientFeedback_reviewedById_fkey` FOREIGN KEY (`reviewedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FeedbackHistory` ADD CONSTRAINT `FeedbackHistory_feedbackId_fkey` FOREIGN KEY (`feedbackId`) REFERENCES `PatientFeedback`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FeedbackHistory` ADD CONSTRAINT `FeedbackHistory_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SystemBackup` ADD CONSTRAINT `SystemBackup_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BackupRestoreLog` ADD CONSTRAINT `BackupRestoreLog_restoredById_fkey` FOREIGN KEY (`restoredById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX `LabCase_patientId_idx` ON `LabCase`(`patientId`);

-- Additional Database Integrity CHECK Constraints
ALTER TABLE `Expense` ADD CONSTRAINT `chk_expense_positive` CHECK (`amountEtb` > 0);
ALTER TABLE `LabCase` ADD CONSTRAINT `chk_lab_costs_non_neg` CHECK (`estimatedCostEtb` >= 0 AND `actualCostEtb` >= 0 AND `paidEtb` >= 0);
ALTER TABLE `LabCasePayment` ADD CONSTRAINT `chk_lab_payment_positive` CHECK (`amountEtb` > 0);
ALTER TABLE `PatientFeedback` ADD CONSTRAINT `chk_feedback_rating` CHECK (`rating` >= 1 AND `rating` <= 5);
