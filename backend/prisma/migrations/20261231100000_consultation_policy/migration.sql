ALTER TABLE `Doctor`
  ADD COLUMN `maxSessionHours` INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN `breakHours` INTEGER NOT NULL DEFAULT 0;

CREATE TABLE `UsedMeetingLink` (
  `fingerprint` CHAR(64) NOT NULL,
  PRIMARY KEY (`fingerprint`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `UsedMeetingLink` (`fingerprint`)
SELECT DISTINCT SHA2(`meetingLink`,256) FROM `Appointment` WHERE `meetingLink` IS NOT NULL;
