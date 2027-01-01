CREATE TABLE PanelGrant (
 doctorId INT NOT NULL, version INT NOT NULL, tier VARCHAR(12) NOT NULL, reason VARCHAR(24) NOT NULL,
 startedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), endsAt DATETIME(3),
 preference VARCHAR(12), dismissed BOOLEAN NOT NULL DEFAULT false,
 PRIMARY KEY (doctorId,version),
 CONSTRAINT PanelGrant_doctorId_fkey FOREIGN KEY (doctorId) REFERENCES Doctor(id) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE Checkout ADD COLUMN origin VARCHAR(16), ADD COLUMN policyVersion INT,
 ADD COLUMN exitReason VARCHAR(16), ADD INDEX Checkout_status_createdAt_idx (status,createdAt);
INSERT INTO PanelGrant (doctorId,version,tier,reason)
 SELECT id,1,'GOLD','PILOT' FROM Doctor;
