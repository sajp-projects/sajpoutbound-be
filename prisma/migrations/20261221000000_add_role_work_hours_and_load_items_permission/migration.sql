-- AlterTable
ALTER TABLE `Role` ADD COLUMN `workHoursEnabled` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `Permission` MODIFY `action` ENUM('CREATE', 'READ', 'UPDATE', 'DELETE', 'WEIGH', 'VERIFY_PLATE', 'VERIFY_PLATE_MANUAL', 'CHANGE_CUSTOMER', 'REVISE_DO', 'UNARCHIVE', 'READ_ARCHIVED', 'CHOSE_PRODUCT', 'UPDATE_TALLY', 'UPDATE_KENEK', 'TRANSFER_ITEMS', 'REDUCE_ITEMS', 'CANCEL_ITEMS', 'UPDATE_WEIGHING_METHOD', 'MANUAL_WEIGHING_OVERRIDE', 'LOAD_ITEMS') NOT NULL;

-- CreateTable
CREATE TABLE `RoleWorkHour` (
    `id` VARCHAR(191) NOT NULL,
    `roleId` VARCHAR(191) NOT NULL,
    `dayOfWeek` INTEGER NOT NULL,
    `startTime` VARCHAR(5) NOT NULL,
    `endTime` VARCHAR(5) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `RoleWorkHour_roleId_dayOfWeek_idx`(`roleId`, `dayOfWeek`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `RoleWorkHour` ADD CONSTRAINT `RoleWorkHour_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `Role`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Data: create the shipment:LOAD_ITEMS permission (Muat Barang & Batal Muat)
INSERT INTO `Permission` (`id`, `name`, `description`, `resource`, `action`, `createdAt`, `updatedAt`)
SELECT UUID(), 'shipment:LOAD_ITEMS', 'Mengizinkan untuk muat barang dan batal muat barang pada pengiriman', 'shipment', 'LOAD_ITEMS', NOW(3), NOW(3)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM `Permission` WHERE `resource` = 'shipment' AND `action` = 'LOAD_ITEMS'
);

-- Data: Muat Barang used to be covered by shipment:UPDATE, so every role that
-- has shipment:UPDATE keeps the ability to load items.
INSERT INTO `RolePermission` (`id`, `roleId`, `permissionId`, `createdAt`, `updatedAt`)
SELECT UUID(), rp.`roleId`, li.`id`, NOW(3), NOW(3)
FROM `RolePermission` rp
JOIN `Permission` up ON up.`id` = rp.`permissionId` AND up.`resource` = 'shipment' AND up.`action` = 'UPDATE'
JOIN `Permission` li ON li.`resource` = 'shipment' AND li.`action` = 'LOAD_ITEMS'
WHERE NOT EXISTS (
    SELECT 1 FROM `RolePermission` x WHERE x.`roleId` = rp.`roleId` AND x.`permissionId` = li.`id`
);
