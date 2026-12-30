-- AlterTable
ALTER TABLE `Checkout` ADD COLUMN `doctorId` INTEGER NULL,
    ADD COLUMN `endAt` DATETIME(3) NULL,
    ADD COLUMN `holdUntil` DATETIME(3) NULL,
    ADD COLUMN `nextCheck` DATETIME(3) NULL,
    ADD COLUMN `provider` VARCHAR(16) NULL,
    ADD COLUMN `startAt` DATETIME(3) NULL;

-- CreateIndex
CREATE INDEX `Checkout_doctorId_status_startAt_idx` ON `Checkout`(`doctorId`, `status`, `startAt`);

-- CreateIndex
CREATE INDEX `Checkout_patientId_status_startAt_idx` ON `Checkout`(`patientId`, `status`, `startAt`);

-- CreateIndex
CREATE INDEX `Checkout_status_nextCheck_idx` ON `Checkout`(`status`, `nextCheck`);

-- AddForeignKey
ALTER TABLE `Checkout` ADD CONSTRAINT `Checkout_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

