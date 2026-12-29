ALTER TABLE `user_sessions`
  ADD COLUMN `remember_me` BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE `goods_receipt_items`
  ADD COLUMN `damaged_quantity` DECIMAL(14, 3) NOT NULL DEFAULT 0;
