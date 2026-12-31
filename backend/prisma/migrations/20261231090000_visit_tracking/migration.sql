-- AlterTable
ALTER TABLE `SupportCase` ADD COLUMN `checkoutId` VARCHAR(80) NULL;

-- CreateTable
CREATE TABLE `WaitRequest` (
    `patientId` INTEGER NOT NULL,
    `doctorId` INTEGER NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `nextCheck` DATETIME(3) NOT NULL,

    INDEX `WaitRequest_nextCheck_idx`(`nextCheck`),
    PRIMARY KEY (`patientId`, `doctorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ScheduleChange` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `appointmentId` INTEGER NOT NULL,
    `actorId` INTEGER NOT NULL,
    `beforeStart` DATETIME(3) NOT NULL,
    `beforeEnd` DATETIME(3) NOT NULL,
    `afterStart` DATETIME(3) NOT NULL,
    `afterEnd` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ScheduleChange_appointmentId_createdAt_idx`(`appointmentId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaymentEntry` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `checkoutId` VARCHAR(80) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `amount` INTEGER NOT NULL,
    `reference` VARCHAR(120) NOT NULL,
    `reversesId` INTEGER NULL,
    `adminId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PaymentEntry_reference_key`(`reference`),
    UNIQUE INDEX `PaymentEntry_reversesId_key`(`reversesId`),
    INDEX `PaymentEntry_checkoutId_createdAt_idx`(`checkoutId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `SupportCase_checkoutId_resolvedAt_idx` ON `SupportCase`(`checkoutId`, `resolvedAt`);

-- AddForeignKey
ALTER TABLE `SupportCase` ADD CONSTRAINT `SupportCase_checkoutId_fkey` FOREIGN KEY (`checkoutId`) REFERENCES `Checkout`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WaitRequest` ADD CONSTRAINT `WaitRequest_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WaitRequest` ADD CONSTRAINT `WaitRequest_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ScheduleChange` ADD CONSTRAINT `ScheduleChange_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaymentEntry` ADD CONSTRAINT `PaymentEntry_checkoutId_fkey` FOREIGN KEY (`checkoutId`) REFERENCES `Checkout`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
