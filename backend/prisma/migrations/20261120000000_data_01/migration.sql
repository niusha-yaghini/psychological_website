CREATE TABLE `SeedRecord` (
  `sourceKey` VARCHAR(191) NOT NULL,
  `model` VARCHAR(64) NOT NULL,
  `recordId` INTEGER NOT NULL,
  `datasetVersion` INTEGER NOT NULL,
  `lastApplied` JSON NOT NULL,
  `synchronizedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`sourceKey`),
  UNIQUE INDEX `SeedRecord_model_recordId_key` (`model`, `recordId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `DemoIdentity` (
  `phone` VARCHAR(20) NOT NULL,
  `userId` INTEGER NOT NULL,
  PRIMARY KEY (`userId`),
  UNIQUE INDEX `DemoIdentity_phone_key` (`phone`),
  CONSTRAINT `DemoIdentity_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Patient` ADD COLUMN `profileDetails` JSON NULL;
ALTER TABLE `UserSettings` ADD COLUMN `notificationSettings` JSON NULL;
ALTER TABLE `Notification` ADD COLUMN `appointmentId` INTEGER NULL,
  ADD INDEX `Notification_appointmentId_idx` (`appointmentId`),
  ADD CONSTRAINT `Notification_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE `DemoPatientAssignment` (
  `doctorId` INTEGER NOT NULL,
  `patientId` INTEGER NOT NULL,
  PRIMARY KEY (`doctorId`, `patientId`),
  INDEX `DemoPatientAssignment_patientId_idx` (`patientId`),
  CONSTRAINT `DemoPatientAssignment_doctorId_fkey` FOREIGN KEY (`doctorId`) REFERENCES `Doctor` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `DemoPatientAssignment_patientId_fkey` FOREIGN KEY (`patientId`) REFERENCES `Patient` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
