ALTER TABLE `Podcast` ADD COLUMN `transcript` JSON NULL;

CREATE TABLE `WorkshopComment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `workshopId` INTEGER NOT NULL,
    `authorId` INTEGER NOT NULL,
    `body` VARCHAR(800) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`id`),
    INDEX `WorkshopComment_workshopId_id_idx` (`workshopId`, `id`),
    INDEX `WorkshopComment_authorId_idx` (`authorId`),
    CONSTRAINT `WorkshopComment_workshopId_fkey` FOREIGN KEY (`workshopId`) REFERENCES `Workshop`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `WorkshopComment_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
