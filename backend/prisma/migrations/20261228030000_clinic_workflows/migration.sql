-- AlterTable
ALTER TABLE `Doctor` ADD COLUMN `closedDates` JSON NULL;

-- AlterTable
ALTER TABLE `Appointment` ADD COLUMN `linkNoticeSentAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Workshop` ADD COLUMN `registrationOpen` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `WorkshopRegistration` (
    `workshopId` INTEGER NOT NULL,
    `patientId` INTEGER NOT NULL,
    `registeredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `cancelledAt` DATETIME(3) NULL,

    INDEX `WorkshopRegistration_patientId_cancelledAt_idx`(`patientId`, `cancelledAt`),
    PRIMARY KEY (`workshopId`, `patientId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `WorkshopRegistration` ADD CONSTRAINT `WorkshopRegistration_workshopId_fkey` FOREIGN KEY (`workshopId`) REFERENCES `Workshop`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WorkshopRegistration` ADD CONSTRAINT `WorkshopRegistration_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
