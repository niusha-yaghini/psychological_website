CREATE TABLE PanelRevision (scope VARCHAR(48) NOT NULL PRIMARY KEY, revision BIGINT NOT NULL DEFAULT 1) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE CommandReceipt (userId INT NOT NULL, requestId CHAR(36) NOT NULL, fingerprint CHAR(64) NOT NULL, createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), PRIMARY KEY(userId, requestId)) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE Checkout ADD COLUMN attempts INT NOT NULL DEFAULT 0;
ALTER TABLE DeliveryReceipt ADD COLUMN attempts INT NOT NULL DEFAULT 0, ADD COLUMN nextAttempt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), ADD COLUMN lease CHAR(36) NULL;

-- Invalidate in the writer's transaction, including direct writes by independent workers.
CREATE TRIGGER panel_Appointment_INSERT AFTER INSERT ON `Appointment` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',NEW.doctorId)),(CONCAT('P:',NEW.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Appointment_UPDATE AFTER UPDATE ON `Appointment` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',NEW.doctorId)),(CONCAT('P:',NEW.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Appointment_DELETE AFTER DELETE ON `Appointment` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',OLD.doctorId)),(CONCAT('P:',OLD.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Notification_INSERT AFTER INSERT ON `Notification` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('N:',NEW.userId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Notification_UPDATE AFTER UPDATE ON `Notification` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('N:',NEW.userId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Notification_DELETE AFTER DELETE ON `Notification` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('N:',OLD.userId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_UserSettings_INSERT AFTER INSERT ON `UserSettings` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('U:',NEW.userId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_UserSettings_UPDATE AFTER UPDATE ON `UserSettings` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('U:',NEW.userId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_UserSettings_DELETE AFTER DELETE ON `UserSettings` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('U:',OLD.userId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Patient_INSERT AFTER INSERT ON `Patient` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',NEW.id))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Patient_UPDATE AFTER UPDATE ON `Patient` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',NEW.id))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Patient_DELETE AFTER DELETE ON `Patient` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',OLD.id))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Doctor_INSERT AFTER INSERT ON `Doctor` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',NEW.id)),('directory')
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Doctor_UPDATE AFTER UPDATE ON `Doctor` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',NEW.id)),('directory')
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Doctor_DELETE AFTER DELETE ON `Doctor` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',OLD.id)),('directory')
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_ProfessionalApplication_INSERT AFTER INSERT ON `ProfessionalApplication` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES ('directory')
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_ProfessionalApplication_UPDATE AFTER UPDATE ON `ProfessionalApplication` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES ('directory')
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_ProfessionalApplication_DELETE AFTER DELETE ON `ProfessionalApplication` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES ('directory')
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Checkout_INSERT AFTER INSERT ON `Checkout` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',NEW.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Checkout_UPDATE AFTER UPDATE ON `Checkout` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',NEW.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Checkout_DELETE AFTER DELETE ON `Checkout` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',OLD.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Medication_INSERT AFTER INSERT ON `Medication` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',NEW.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Medication_UPDATE AFTER UPDATE ON `Medication` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',NEW.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Medication_DELETE AFTER DELETE ON `Medication` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('P:',OLD.patientId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Exercise_INSERT AFTER INSERT ON `Exercise` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=NEW.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Exercise_UPDATE AFTER UPDATE ON `Exercise` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=NEW.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Exercise_DELETE AFTER DELETE ON `Exercise` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=OLD.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Review_INSERT AFTER INSERT ON `Review` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=NEW.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Review_UPDATE AFTER UPDATE ON `Review` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=NEW.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Review_DELETE AFTER DELETE ON `Review` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=OLD.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_SessionNote_INSERT AFTER INSERT ON `SessionNote` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',NEW.doctorId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_SessionNote_UPDATE AFTER UPDATE ON `SessionNote` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',NEW.doctorId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_SessionNote_DELETE AFTER DELETE ON `SessionNote` FOR EACH ROW
  INSERT INTO PanelRevision(scope) VALUES (CONCAT('D:',OLD.doctorId))
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Transaction_INSERT AFTER INSERT ON `Transaction` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=NEW.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Transaction_UPDATE AFTER UPDATE ON `Transaction` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=NEW.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
CREATE TRIGGER panel_Transaction_DELETE AFTER DELETE ON `Transaction` FOR EACH ROW
  INSERT INTO PanelRevision(scope) SELECT CONCAT(roles.prefix, IF(roles.prefix='D:',a.doctorId,a.patientId)) FROM Appointment a CROSS JOIN (SELECT 'D:' AS prefix UNION ALL SELECT 'P:') roles WHERE a.id=OLD.appointmentId
  ON DUPLICATE KEY UPDATE revision=revision+1;
