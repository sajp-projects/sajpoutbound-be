-- Rename PERMISSION_ACTION CHOSE_PRODUCT -> LOAD_ANY_WAREHOUSE.
-- The Permission row keeps its id, so every RolePermission assignment is kept.

-- 1. Allow both values while rows are moved over
ALTER TABLE `Permission` MODIFY `action` ENUM('CREATE', 'READ', 'UPDATE', 'DELETE', 'WEIGH', 'VERIFY_PLATE', 'VERIFY_PLATE_MANUAL', 'CHANGE_CUSTOMER', 'REVISE_DO', 'UNARCHIVE', 'READ_ARCHIVED', 'CHOSE_PRODUCT', 'UPDATE_TALLY', 'UPDATE_KENEK', 'TRANSFER_ITEMS', 'REDUCE_ITEMS', 'CANCEL_ITEMS', 'UPDATE_WEIGHING_METHOD', 'MANUAL_WEIGHING_OVERRIDE', 'LOAD_ITEMS', 'LOAD_ANY_WAREHOUSE') NOT NULL;

-- 2. Move the rows, with names and descriptions that explain the pair
UPDATE `Permission`
SET `name` = CASE WHEN `name` = CONCAT(`resource`, ':CHOSE_PRODUCT') THEN CONCAT(`resource`, ':LOAD_ANY_WAREHOUSE') ELSE `name` END,
    `action` = 'LOAD_ANY_WAREHOUSE',
    `description` = 'Mengizinkan untuk muat barang dari semua gudang, tidak hanya gudang pengguna (perlu LOAD_ITEMS)',
    `updatedAt` = NOW(3)
WHERE `action` = 'CHOSE_PRODUCT';

UPDATE `Permission`
SET `description` = 'Mengizinkan untuk muat barang dan batal muat pada pengiriman',
    `updatedAt` = NOW(3)
WHERE `resource` = 'shipment' AND `action` = 'LOAD_ITEMS';

-- 3. Drop the old value
ALTER TABLE `Permission` MODIFY `action` ENUM('CREATE', 'READ', 'UPDATE', 'DELETE', 'WEIGH', 'VERIFY_PLATE', 'VERIFY_PLATE_MANUAL', 'CHANGE_CUSTOMER', 'REVISE_DO', 'UNARCHIVE', 'READ_ARCHIVED', 'UPDATE_TALLY', 'UPDATE_KENEK', 'TRANSFER_ITEMS', 'REDUCE_ITEMS', 'CANCEL_ITEMS', 'UPDATE_WEIGHING_METHOD', 'MANUAL_WEIGHING_OVERRIDE', 'LOAD_ITEMS', 'LOAD_ANY_WAREHOUSE') NOT NULL;
