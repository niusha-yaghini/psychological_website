-- AlterTable
ALTER TABLE `Appointment` ADD COLUMN `patientRemindedAt` DATETIME(3) NULL,
    ADD COLUMN `patientReminderAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `Review` ADD COLUMN `moderatedAt` DATETIME(3) NULL,
    ADD COLUMN `moderatorId` VARCHAR(80) NULL;

-- AlterTable
ALTER TABLE `QuestionnaireResponse` ADD COLUMN `storageAgreedAt` DATETIME(3) NULL;

-- CreateIndex
CREATE INDEX `Appointment_status_linkNoticeSentAt_startAt_idx` ON `Appointment`(`status`, `linkNoticeSentAt`, `startAt`);

-- CreateIndex
CREATE INDEX `Appointment_status_patientReminderAt_idx` ON `Appointment`(`status`, `patientReminderAt`);
