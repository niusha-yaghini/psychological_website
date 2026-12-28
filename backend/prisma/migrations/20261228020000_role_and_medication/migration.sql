-- AlterTable
ALTER TABLE `Medication` ADD COLUMN `courseCompleted` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `AuthSession` ADD COLUMN `issuedRole` ENUM('PATIENT', 'DOCTOR', 'ADMIN') NULL;

