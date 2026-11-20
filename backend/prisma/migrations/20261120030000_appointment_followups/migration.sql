ALTER TABLE `Appointment`
  MODIFY COLUMN `status` ENUM('CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW') NOT NULL,
  ADD COLUMN `endNoticeSentAt` DATETIME(3) NULL,
  ADD COLUMN `noShowAt` DATETIME(3) NULL,
  ADD COLUMN `resolvedAt` DATETIME(3) NULL,
  ADD COLUMN `resolvedByDoctorId` INTEGER NULL,
  ADD INDEX `Appointment_status_endAt_idx` (`status`, `endAt`),
  ADD INDEX `Appointment_status_endNoticeSentAt_endAt_idx` (`status`, `endNoticeSentAt`, `endAt`),
  ADD INDEX `Appointment_resolvedByDoctorId_idx` (`resolvedByDoctorId`),
  ADD CONSTRAINT `Appointment_resolvedByDoctorId_fkey` FOREIGN KEY (`resolvedByDoctorId`)
    REFERENCES `Doctor` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
