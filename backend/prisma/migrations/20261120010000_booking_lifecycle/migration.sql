-- Preserve historical dispositions and associations before narrowing the live lifecycle.
ALTER TABLE Appointment ADD COLUMN legacyStatus VARCHAR(20) NULL;
UPDATE Appointment
SET legacyStatus = CAST(status AS CHAR), status = 'CANCELLED'
WHERE status IN ('PENDING', 'NO_SHOW');
ALTER TABLE Appointment MODIFY COLUMN status ENUM('CONFIRMED', 'CANCELLED', 'COMPLETED') NOT NULL;

-- Only demo payment attempts use the key at present. Existing payments retain their values.
ALTER TABLE `Transaction` ADD COLUMN bookingKey VARCHAR(64) NULL;
CREATE UNIQUE INDEX Transaction_bookingKey_key ON `Transaction`(bookingKey);

-- A previous approval message is not evidence of payment.
ALTER TABLE Notification ADD COLUMN legacyType VARCHAR(20) NULL;
UPDATE Notification
SET legacyType = CAST(type AS CHAR), type = 'SYSTEM'
WHERE type = 'CONFIRMED';
ALTER TABLE Notification MODIFY COLUMN type ENUM(
  'BOOKING', 'CANCELLED', 'REMINDER', 'EXERCISE', 'NOTE', 'PAYMENT', 'REVIEW', 'SYSTEM'
) NOT NULL;
