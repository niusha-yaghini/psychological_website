-- AlterTable
ALTER TABLE `SupportCase` ADD COLUMN `assignedTo` INTEGER NULL,
    ADD COLUMN `dueAt` DATETIME(3) NULL,
    ADD COLUMN `escalated` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `priority` VARCHAR(12) NOT NULL DEFAULT 'NORMAL',
    ADD COLUMN `visible` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `ConsentEvent` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `kind` VARCHAR(24) NOT NULL,
    `version` INTEGER NOT NULL,
    `accepted` BOOLEAN NOT NULL,
    `reference` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ConsentEvent_userId_kind_id_idx`(`userId`, `kind`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CaseMessage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `caseId` INTEGER NOT NULL,
    `staff` BOOLEAN NOT NULL,
    `body` VARCHAR(600) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CaseMessage_caseId_id_idx`(`caseId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PhoneRequest` (
    `caseId` INTEGER NOT NULL,
    `oldPhone` VARCHAR(20) NULL,
    `newPhone` VARCHAR(20) NULL,
    `state` VARCHAR(16) NOT NULL DEFAULT 'PENDING',
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `PhoneRequest_state_expiresAt_idx`(`state`, `expiresAt`),
    PRIMARY KEY (`caseId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DeliveryReceipt` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `channel` VARCHAR(16) NOT NULL,
    `dedup` VARCHAR(120) NULL,
    `status` VARCHAR(16) NOT NULL,
    `cost` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `DeliveryReceipt_dedup_key`(`dedup`),
    INDEX `DeliveryReceipt_channel_createdAt_idx`(`channel`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `SupportCase_userId_visible_id_idx` ON `SupportCase`(`userId`, `visible`, `id`);

-- AddForeignKey
ALTER TABLE `ConsentEvent` ADD CONSTRAINT `ConsentEvent_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseMessage` ADD CONSTRAINT `CaseMessage_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `SupportCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PhoneRequest` ADD CONSTRAINT `PhoneRequest_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `SupportCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Legacy payment requests were already exposed on the owner's receipt.
UPDATE SupportCase SET visible = true WHERE checkoutId IS NOT NULL AND category = 'PAYMENT';
