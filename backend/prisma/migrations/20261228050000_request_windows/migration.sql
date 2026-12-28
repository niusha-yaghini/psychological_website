-- CreateTable
CREATE TABLE `RequestWindow` (
    `digest` CHAR(64) NOT NULL,
    `count` INTEGER NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `RequestWindow_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`digest`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Checkout_patientId_createdAt_idx` ON `Checkout`(`patientId`, `createdAt`);
