-- CreateTable
CREATE TABLE `ProfessionalApplication` (
    `doctorId` INTEGER NOT NULL,
    `license` VARCHAR(40) NOT NULL,
    `reservedLicense` VARCHAR(40) NULL,
    `membership` VARCHAR(40) NULL,
    `degree` VARCHAR(80) NOT NULL,
    `field` VARCHAR(120) NOT NULL,
    `province` VARCHAR(80) NOT NULL,
    `city` VARCHAR(80) NOT NULL,
    `acceptedAt` DATETIME(3) NOT NULL,
    `policyVersion` INTEGER NOT NULL DEFAULT 1,
    `state` ENUM('PENDING', 'CORRECTION', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'REVOKED') NOT NULL DEFAULT 'PENDING',
    `validUntil` DATETIME(3) NULL,
    `visible` BOOLEAN NOT NULL DEFAULT false,
    `applicantMessage` VARCHAR(800) NULL,
    `documentRequested` BOOLEAN NOT NULL DEFAULT false,
    `developmentOnly` BOOLEAN NOT NULL DEFAULT false,
    `revision` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ProfessionalApplication_reservedLicense_key`(`reservedLicense`),
    INDEX `ProfessionalApplication_state_createdAt_idx`(`state`, `createdAt`),
    INDEX `ProfessionalApplication_license_idx`(`license`),
    PRIMARY KEY (`doctorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProfessionalEvidence` (
    `doctorId` INTEGER NOT NULL,
    `ciphertext` MEDIUMBLOB NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`doctorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProfessionalReview` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `doctorId` INTEGER NOT NULL,
    `reviewerId` INTEGER NOT NULL,
    `decision` VARCHAR(30) NOT NULL,
    `source` VARCHAR(50) NOT NULL,
    `result` VARCHAR(32) NOT NULL,
    `license` VARCHAR(40) NOT NULL,
    `specialty` VARCHAR(150) NOT NULL,
    `validUntil` DATETIME(3) NULL,
    `internalNote` VARCHAR(800) NOT NULL,
    `revision` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ProfessionalReview_doctorId_revision_key`(`doctorId`, `revision`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdminCredential` (
    `userId` INTEGER NOT NULL,
    `passwordHash` VARCHAR(200) NOT NULL,
    `production` BOOLEAN NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdminEvent` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `adminId` INTEGER NULL,
    `action` VARCHAR(64) NOT NULL,
    `entity` VARCHAR(40) NOT NULL,
    `target` VARCHAR(96) NULL,
    `reason` VARCHAR(80) NULL,
    `requestId` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdminEvent_createdAt_idx`(`createdAt`),
    INDEX `AdminEvent_entity_target_idx`(`entity`, `target`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupportCase` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `appointmentId` INTEGER NULL,
    `category` VARCHAR(32) NOT NULL,
    `note` VARCHAR(600) NOT NULL,
    `resolvedAt` DATETIME(3) NULL,
    `resolution` VARCHAR(600) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SupportCase_resolvedAt_createdAt_idx`(`resolvedAt`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Announcement` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `message` VARCHAR(500) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Announcement_active_createdAt_idx`(`active`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProfessionalApplication` ADD CONSTRAINT `ProfessionalApplication_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfessionalEvidence` ADD CONSTRAINT `ProfessionalEvidence_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `ProfessionalApplication`(`doctorId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfessionalReview` ADD CONSTRAINT `ProfessionalReview_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `ProfessionalApplication`(`doctorId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfessionalReview` ADD CONSTRAINT `ProfessionalReview_reviewerId_fkey` FOREIGN KEY (`reviewerId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdminCredential` ADD CONSTRAINT `AdminCredential_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdminEvent` ADD CONSTRAINT `AdminEvent_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupportCase` ADD CONSTRAINT `SupportCase_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupportCase` ADD CONSTRAINT `SupportCase_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
