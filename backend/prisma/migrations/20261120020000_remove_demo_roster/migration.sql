-- The obsolete join table has outgoing profile foreign keys only.
DROP TABLE `DemoPatientAssignment`;

-- Preserve every other seed ledger entry.
DELETE FROM `SeedRecord`
WHERE `model` REGEXP '^demoPatientAssignment:[0-9]+$'
  AND `sourceKey` REGEXP '^demo:patient:[0-9]+:assignment$';
