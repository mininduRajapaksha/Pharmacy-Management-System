-- CreateTable
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(80) NULL,
    `email` VARCHAR(254) NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `display_name` VARCHAR(160) NOT NULL,
    `employee_id` BIGINT UNSIGNED NULL,
    `customer_id` BIGINT UNSIGNED NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `password_changed_at` DATETIME(3) NULL,

    UNIQUE INDEX `uq_users_username`(`username`),
    UNIQUE INDEX `uq_users_email`(`email`),
    UNIQUE INDEX `uq_users_employee_id`(`employee_id`),
    UNIQUE INDEX `uq_users_customer_id`(`customer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(48) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(500) NULL,
    `is_system` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_roles_code`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `user_id` BIGINT UNSIGNED NOT NULL,
    `role_id` BIGINT UNSIGNED NOT NULL,
    `assigned_by_user_id` BIGINT UNSIGNED NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_user_roles_role`(`role_id`),
    INDEX `idx_user_roles_assigner`(`assigned_by_user_id`),
    PRIMARY KEY (`user_id`, `role_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `employees` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `employee_number` VARCHAR(40) NOT NULL,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(254) NULL,
    `phone` VARCHAR(32) NULL,
    `job_title` VARCHAR(100) NULL,
    `hire_date` DATE NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_employees_employee_number`(`employee_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `customer_number` VARCHAR(40) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `phone` VARCHAR(32) NULL,
    `email` VARCHAR(254) NULL,
    `address` VARCHAR(500) NULL,
    `notes` TEXT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_customers_customer_number`(`customer_number`),
    INDEX `idx_customers_name`(`name`),
    INDEX `idx_customers_phone`(`phone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_sessions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `refresh_token_hash` CHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `last_used_at` DATETIME(3) NULL,

    UNIQUE INDEX `uq_user_sessions_token_hash`(`refresh_token_hash`),
    INDEX `idx_user_sessions_user_expiry`(`user_id`, `expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `token_hash` CHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expires_at` DATETIME(3) NOT NULL,
    `used_at` DATETIME(3) NULL,
    `revoked_at` DATETIME(3) NULL,

    UNIQUE INDEX `uq_password_reset_tokens_hash`(`token_hash`),
    INDEX `idx_password_reset_user_expiry`(`user_id`, `expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `setting_key` VARCHAR(100) NOT NULL,
    `setting_value` JSON NOT NULL,
    `updated_by_user_id` BIGINT UNSIGNED NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_system_settings_key`(`setting_key`),
    INDEX `idx_system_settings_updated_by`(`updated_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `actor_user_id` BIGINT UNSIGNED NULL,
    `actor_display_snapshot` VARCHAR(160) NULL,
    `action` VARCHAR(80) NOT NULL,
    `entity_type` VARCHAR(80) NOT NULL,
    `entity_id` VARCHAR(80) NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `request_id` VARCHAR(80) NULL,
    `before_data` JSON NULL,
    `after_data` JSON NULL,
    `metadata` JSON NULL,

    INDEX `idx_audit_actor_time`(`actor_user_id`, `occurred_at`),
    INDEX `idx_audit_entity_time`(`entity_type`, `entity_id`, `occurred_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `medicine_categories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(500) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_medicine_categories_name`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `medicines` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(48) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `category_id` BIGINT UNSIGNED NOT NULL,
    `description` TEXT NULL,
    `manufacturer` VARCHAR(160) NOT NULL,
    `generic_name` VARCHAR(200) NULL,
    `active_ingredient` VARCHAR(200) NULL,
    `strength` VARCHAR(80) NULL,
    `dosage_form` VARCHAR(60) NULL,
    `base_unit` VARCHAR(24) NOT NULL,
    `selling_price` DECIMAL(13, 2) NOT NULL,
    `reorder_level` DECIMAL(14, 3) NOT NULL DEFAULT 0,
    `prescription_required` BOOLEAN NOT NULL DEFAULT false,
    `customer_visible` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_medicines_code`(`code`),
    INDEX `idx_medicines_name`(`name`),
    INDEX `idx_medicines_category`(`category_id`),
    INDEX `idx_medicines_active`(`is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `medicine_batches` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `medicine_id` BIGINT UNSIGNED NOT NULL,
    `batch_number` VARCHAR(80) NOT NULL,
    `manufactured_on` DATE NOT NULL,
    `expiry_date` DATE NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `created_by_user_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `purchase_price` DECIMAL(13, 2) NOT NULL,

    INDEX `idx_medicine_batches_expiry`(`expiry_date`),
    INDEX `idx_medicine_batches_status`(`status`),
    UNIQUE INDEX `uq_medicine_batches_medicine_batch`(`medicine_id`, `batch_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `batch_stock` (
    `batch_id` BIGINT UNSIGNED NOT NULL,
    `quantity_saleable` DECIMAL(14, 3) NOT NULL DEFAULT 0,
    `quantity_quarantined` DECIMAL(14, 3) NOT NULL DEFAULT 0,
    `version` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`batch_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_movements` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `batch_id` BIGINT UNSIGNED NOT NULL,
    `movement_type` VARCHAR(32) NOT NULL,
    `stock_bucket` VARCHAR(16) NOT NULL,
    `quantity_delta` DECIMAL(14, 3) NOT NULL,
    `quantity_before` DECIMAL(14, 3) NOT NULL,
    `quantity_after` DECIMAL(14, 3) NOT NULL,
    `actor_user_id` BIGINT UNSIGNED NOT NULL,
    `goods_receipt_item_id` BIGINT UNSIGNED NULL,
    `sale_batch_allocation_id` BIGINT UNSIGNED NULL,
    `sales_return_item_id` BIGINT UNSIGNED NULL,
    `stock_adjustment_item_id` BIGINT UNSIGNED NULL,
    `occurred_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `note` VARCHAR(500) NULL,

    UNIQUE INDEX `uq_stock_movements_receipt_item`(`goods_receipt_item_id`),
    UNIQUE INDEX `uq_stock_movements_sale_allocation`(`sale_batch_allocation_id`),
    UNIQUE INDEX `uq_stock_movements_return_item`(`sales_return_item_id`),
    UNIQUE INDEX `uq_stock_movements_adjustment_item`(`stock_adjustment_item_id`),
    INDEX `idx_stock_movements_batch_time`(`batch_id`, `occurred_at`),
    INDEX `idx_stock_movements_actor_time`(`actor_user_id`, `occurred_at`),
    INDEX `idx_stock_movements_type_time`(`movement_type`, `occurred_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory_alerts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `alert_type` VARCHAR(32) NOT NULL,
    `medicine_id` BIGINT UNSIGNED NOT NULL,
    `batch_id` BIGINT UNSIGNED NULL,
    `dedupe_key` VARCHAR(160) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    `detected_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `acknowledged_by_user_id` BIGINT UNSIGNED NULL,
    `acknowledged_at` DATETIME(3) NULL,
    `resolved_at` DATETIME(3) NULL,

    UNIQUE INDEX `uq_inventory_alerts_dedupe_key`(`dedupe_key`),
    INDEX `idx_inventory_alerts_status_detected`(`status`, `detected_at`),
    INDEX `idx_inventory_alerts_medicine_status`(`medicine_id`, `status`),
    INDEX `idx_inventory_alerts_batch`(`batch_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_adjustments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `adjustment_number` VARCHAR(48) NOT NULL,
    `reason` VARCHAR(500) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `created_by_user_id` BIGINT UNSIGNED NOT NULL,
    `approved_by_user_id` BIGINT UNSIGNED NULL,
    `approved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_stock_adjustments_number`(`adjustment_number`),
    INDEX `idx_stock_adjustments_status_created`(`status`, `created_at`),
    INDEX `idx_stock_adjustments_creator`(`created_by_user_id`),
    INDEX `idx_stock_adjustments_approver`(`approved_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_adjustment_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `stock_adjustment_id` BIGINT UNSIGNED NOT NULL,
    `batch_id` BIGINT UNSIGNED NOT NULL,
    `stock_bucket` VARCHAR(16) NOT NULL,
    `system_quantity` DECIMAL(14, 3) NOT NULL,
    `counted_quantity` DECIMAL(14, 3) NOT NULL,
    `quantity_delta` DECIMAL(14, 3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_stock_adjustment_items_adjustment`(`stock_adjustment_id`),
    INDEX `idx_stock_adjustment_items_batch`(`batch_id`),
    UNIQUE INDEX `uq_stock_adjustment_items_batch_bucket`(`stock_adjustment_id`, `batch_id`, `stock_bucket`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suppliers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `supplier_code` VARCHAR(40) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `contact_name` VARCHAR(160) NULL,
    `phone` VARCHAR(32) NULL,
    `email` VARCHAR(254) NULL,
    `address` VARCHAR(500) NULL,
    `registration_number` VARCHAR(80) NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_suppliers_code`(`supplier_code`),
    INDEX `idx_suppliers_name`(`name`),
    INDEX `idx_suppliers_status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `po_number` VARCHAR(48) NOT NULL,
    `supplier_id` BIGINT UNSIGNED NOT NULL,
    `order_date` DATE NOT NULL,
    `expected_date` DATE NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    `created_by_user_id` BIGINT UNSIGNED NOT NULL,
    `approved_by_user_id` BIGINT UNSIGNED NULL,
    `approved_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `currency` CHAR(3) NOT NULL DEFAULT 'LKR',
    `subtotal` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `tax_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `total_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_purchase_orders_number`(`po_number`),
    INDEX `idx_purchase_orders_supplier_date`(`supplier_id`, `order_date`),
    INDEX `idx_purchase_orders_status_date`(`status`, `order_date`),
    INDEX `idx_purchase_orders_creator`(`created_by_user_id`),
    INDEX `idx_purchase_orders_approver`(`approved_by_user_id`),
    INDEX `idx_purchase_orders_order_date`(`order_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_order_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `purchase_order_id` BIGINT UNSIGNED NOT NULL,
    `line_number` SMALLINT UNSIGNED NOT NULL,
    `medicine_id` BIGINT UNSIGNED NOT NULL,
    `ordered_quantity` DECIMAL(14, 3) NOT NULL,
    `unit_cost` DECIMAL(13, 2) NOT NULL,
    `tax_rate` DECIMAL(7, 4) NOT NULL DEFAULT 0,
    `line_total` DECIMAL(13, 2) NOT NULL,

    INDEX `idx_purchase_order_items_medicine`(`medicine_id`),
    UNIQUE INDEX `uq_purchase_order_items_line`(`purchase_order_id`, `line_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_order_status_history` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `purchase_order_id` BIGINT UNSIGNED NOT NULL,
    `from_status` VARCHAR(24) NULL,
    `to_status` VARCHAR(24) NOT NULL,
    `changed_by_user_id` BIGINT UNSIGNED NOT NULL,
    `changed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `note` VARCHAR(500) NULL,

    INDEX `idx_po_status_history_order_time`(`purchase_order_id`, `changed_at`),
    INDEX `idx_po_status_history_user`(`changed_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `goods_receipts` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `receipt_number` VARCHAR(48) NOT NULL,
    `purchase_order_id` BIGINT UNSIGNED NOT NULL,
    `supplier_delivery_number` VARCHAR(80) NULL,
    `received_by_user_id` BIGINT UNSIGNED NOT NULL,
    `received_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_goods_receipts_number`(`receipt_number`),
    INDEX `idx_goods_receipts_order_date`(`purchase_order_id`, `received_at`),
    INDEX `idx_goods_receipts_receiver`(`received_by_user_id`),
    INDEX `idx_goods_receipts_status`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `goods_receipt_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `goods_receipt_id` BIGINT UNSIGNED NOT NULL,
    `line_number` SMALLINT UNSIGNED NOT NULL,
    `purchase_order_item_id` BIGINT UNSIGNED NOT NULL,
    `medicine_batch_id` BIGINT UNSIGNED NOT NULL,
    `received_quantity` DECIMAL(14, 3) NOT NULL,
    `actual_unit_cost` DECIMAL(13, 2) NOT NULL,

    INDEX `idx_goods_receipt_items_po_item`(`purchase_order_item_id`),
    INDEX `idx_goods_receipt_items_batch`(`medicine_batch_id`),
    UNIQUE INDEX `uq_goods_receipt_items_line`(`goods_receipt_id`, `line_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prescriptions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `customer_id` BIGINT UNSIGNED NOT NULL,
    `reference_number` VARCHAR(48) NOT NULL,
    `prescribed_on` DATE NOT NULL,
    `expires_on` DATE NULL,
    `prescriber_name` VARCHAR(160) NOT NULL,
    `prescriber_registration` VARCHAR(80) NULL,
    `status` VARCHAR(24) NOT NULL,
    `created_by_user_id` BIGINT UNSIGNED NOT NULL,
    `reviewed_by_user_id` BIGINT UNSIGNED NULL,
    `reviewed_at` DATETIME(3) NULL,
    `verification_notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_prescriptions_reference`(`reference_number`),
    INDEX `idx_prescriptions_customer_date`(`customer_id`, `prescribed_on`),
    INDEX `idx_prescriptions_status_date`(`status`, `prescribed_on`),
    INDEX `idx_prescriptions_creator`(`created_by_user_id`),
    INDEX `idx_prescriptions_reviewer`(`reviewed_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prescription_documents` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `prescription_id` BIGINT UNSIGNED NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `original_filename` VARCHAR(255) NOT NULL,
    `content_type` VARCHAR(100) NOT NULL,
    `uploaded_by_user_id` BIGINT UNSIGNED NOT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_prescription_documents_prescription`(`prescription_id`),
    INDEX `idx_prescription_documents_uploader`(`uploaded_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prescription_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `prescription_id` BIGINT UNSIGNED NOT NULL,
    `line_number` SMALLINT UNSIGNED NOT NULL,
    `medicine_id` BIGINT UNSIGNED NOT NULL,
    `prescribed_quantity` DECIMAL(14, 3) NOT NULL,
    `dosage_instructions` VARCHAR(500) NOT NULL,
    `duration_days` SMALLINT UNSIGNED NULL,
    `notes` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_prescription_items_medicine`(`medicine_id`),
    UNIQUE INDEX `uq_prescription_items_line`(`prescription_id`, `line_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sale_number` VARCHAR(48) NOT NULL,
    `invoice_number` VARCHAR(48) NOT NULL,
    `customer_id` BIGINT UNSIGNED NULL,
    `customer_name_snapshot` VARCHAR(160) NULL,
    `cashier_user_id` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    `sold_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `currency` CHAR(3) NOT NULL DEFAULT 'LKR',
    `subtotal` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `discount_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `tax_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `total_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `notes` TEXT NULL,
    `idempotency_key` VARCHAR(100) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_sales_sale_number`(`sale_number`),
    UNIQUE INDEX `uq_sales_invoice_number`(`invoice_number`),
    UNIQUE INDEX `uq_sales_idempotency_key`(`idempotency_key`),
    INDEX `idx_sales_customer_date`(`customer_id`, `sold_at`),
    INDEX `idx_sales_cashier_date`(`cashier_user_id`, `sold_at`),
    INDEX `idx_sales_status_date`(`status`, `sold_at`),
    INDEX `idx_sales_sold_at`(`sold_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sale_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sale_id` BIGINT UNSIGNED NOT NULL,
    `line_number` SMALLINT UNSIGNED NOT NULL,
    `medicine_id` BIGINT UNSIGNED NOT NULL,
    `prescription_item_id` BIGINT UNSIGNED NULL,
    `medicine_code_snapshot` VARCHAR(48) NOT NULL,
    `medicine_name_snapshot` VARCHAR(200) NOT NULL,
    `quantity` DECIMAL(14, 3) NOT NULL,
    `unit_price` DECIMAL(13, 2) NOT NULL,
    `discount_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `tax_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `line_total` DECIMAL(13, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_sale_items_medicine`(`medicine_id`),
    INDEX `idx_sale_items_prescription_item`(`prescription_item_id`),
    UNIQUE INDEX `uq_sale_items_line`(`sale_id`, `line_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sale_item_batch_allocations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sale_item_id` BIGINT UNSIGNED NOT NULL,
    `batch_id` BIGINT UNSIGNED NOT NULL,
    `quantity` DECIMAL(14, 3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_sale_batch_allocations_batch`(`batch_id`),
    UNIQUE INDEX `uq_sale_batch_allocations_item_batch`(`sale_item_id`, `batch_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sale_payments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sale_id` BIGINT UNSIGNED NOT NULL,
    `payment_method` VARCHAR(24) NOT NULL,
    `amount` DECIMAL(13, 2) NOT NULL,
    `tendered_amount` DECIMAL(13, 2) NOT NULL,
    `change_amount` DECIMAL(13, 2) NOT NULL DEFAULT 0,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `reference` VARCHAR(120) NULL,
    `received_at` DATETIME(3) NULL,
    `recorded_by_user_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_sale_payments_sale_status`(`sale_id`, `status`),
    INDEX `idx_sale_payments_recorder`(`recorded_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales_returns` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `return_number` VARCHAR(48) NOT NULL,
    `sale_id` BIGINT UNSIGNED NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `reason` VARCHAR(500) NOT NULL,
    `requested_by_user_id` BIGINT UNSIGNED NOT NULL,
    `processed_by_user_id` BIGINT UNSIGNED NULL,
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `uq_sales_returns_number`(`return_number`),
    INDEX `idx_sales_returns_sale_date`(`sale_id`, `requested_at`),
    INDEX `idx_sales_returns_status_date`(`status`, `requested_at`),
    INDEX `idx_sales_returns_requester`(`requested_by_user_id`),
    INDEX `idx_sales_returns_processor`(`processed_by_user_id`),
    INDEX `idx_sales_returns_requested_at`(`requested_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales_return_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sales_return_id` BIGINT UNSIGNED NOT NULL,
    `sale_item_batch_allocation_id` BIGINT UNSIGNED NOT NULL,
    `quantity` DECIMAL(14, 3) NOT NULL,
    `disposition` VARCHAR(24) NOT NULL,
    `refund_amount` DECIMAL(13, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_sales_return_items_return`(`sales_return_id`),
    INDEX `idx_sales_return_items_allocation`(`sale_item_batch_allocation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sale_refunds` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `sales_return_id` BIGINT UNSIGNED NOT NULL,
    `processed_by_user_id` BIGINT UNSIGNED NOT NULL,
    `payment_method` VARCHAR(24) NOT NULL,
    `amount` DECIMAL(13, 2) NOT NULL,
    `status` VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    `reference` VARCHAR(120) NULL,
    `processed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_sale_refunds_return_status`(`sales_return_id`, `status`),
    INDEX `idx_sale_refunds_processor`(`processed_by_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_assigned_by_user_id_fkey` FOREIGN KEY (`assigned_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_sessions` ADD CONSTRAINT `user_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_settings` ADD CONSTRAINT `system_settings_updated_by_user_id_fkey` FOREIGN KEY (`updated_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `medicines` ADD CONSTRAINT `medicines_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `medicine_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `medicine_batches` ADD CONSTRAINT `medicine_batches_medicine_id_fkey` FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `medicine_batches` ADD CONSTRAINT `medicine_batches_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `batch_stock` ADD CONSTRAINT `batch_stock_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `medicine_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `medicine_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_sale_batch_allocation_id_fkey` FOREIGN KEY (`sale_batch_allocation_id`) REFERENCES `sale_item_batch_allocations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_goods_receipt_item_id_fkey` FOREIGN KEY (`goods_receipt_item_id`) REFERENCES `goods_receipt_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_sales_return_item_id_fkey` FOREIGN KEY (`sales_return_item_id`) REFERENCES `sales_return_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_stock_adjustment_item_id_fkey` FOREIGN KEY (`stock_adjustment_item_id`) REFERENCES `stock_adjustment_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_alerts` ADD CONSTRAINT `inventory_alerts_medicine_id_fkey` FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_alerts` ADD CONSTRAINT `inventory_alerts_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `medicine_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_alerts` ADD CONSTRAINT `inventory_alerts_acknowledged_by_user_id_fkey` FOREIGN KEY (`acknowledged_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_adjustments` ADD CONSTRAINT `stock_adjustments_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_adjustments` ADD CONSTRAINT `stock_adjustments_approved_by_user_id_fkey` FOREIGN KEY (`approved_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_adjustment_items` ADD CONSTRAINT `stock_adjustment_items_stock_adjustment_id_fkey` FOREIGN KEY (`stock_adjustment_id`) REFERENCES `stock_adjustments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_adjustment_items` ADD CONSTRAINT `stock_adjustment_items_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `medicine_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_orders` ADD CONSTRAINT `purchase_orders_approved_by_user_id_fkey` FOREIGN KEY (`approved_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_order_items` ADD CONSTRAINT `purchase_order_items_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_order_items` ADD CONSTRAINT `purchase_order_items_medicine_id_fkey` FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_order_status_history` ADD CONSTRAINT `purchase_order_status_history_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_order_status_history` ADD CONSTRAINT `purchase_order_status_history_changed_by_user_id_fkey` FOREIGN KEY (`changed_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `goods_receipts` ADD CONSTRAINT `goods_receipts_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `goods_receipts` ADD CONSTRAINT `goods_receipts_received_by_user_id_fkey` FOREIGN KEY (`received_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `goods_receipt_items` ADD CONSTRAINT `goods_receipt_items_goods_receipt_id_fkey` FOREIGN KEY (`goods_receipt_id`) REFERENCES `goods_receipts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `goods_receipt_items` ADD CONSTRAINT `goods_receipt_items_purchase_order_item_id_fkey` FOREIGN KEY (`purchase_order_item_id`) REFERENCES `purchase_order_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `goods_receipt_items` ADD CONSTRAINT `goods_receipt_items_medicine_batch_id_fkey` FOREIGN KEY (`medicine_batch_id`) REFERENCES `medicine_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescriptions` ADD CONSTRAINT `prescriptions_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescriptions` ADD CONSTRAINT `prescriptions_created_by_user_id_fkey` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescriptions` ADD CONSTRAINT `prescriptions_reviewed_by_user_id_fkey` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescription_documents` ADD CONSTRAINT `prescription_documents_prescription_id_fkey` FOREIGN KEY (`prescription_id`) REFERENCES `prescriptions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescription_documents` ADD CONSTRAINT `prescription_documents_uploaded_by_user_id_fkey` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescription_items` ADD CONSTRAINT `prescription_items_prescription_id_fkey` FOREIGN KEY (`prescription_id`) REFERENCES `prescriptions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescription_items` ADD CONSTRAINT `prescription_items_medicine_id_fkey` FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_cashier_user_id_fkey` FOREIGN KEY (`cashier_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_items` ADD CONSTRAINT `sale_items_sale_id_fkey` FOREIGN KEY (`sale_id`) REFERENCES `sales`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_items` ADD CONSTRAINT `sale_items_medicine_id_fkey` FOREIGN KEY (`medicine_id`) REFERENCES `medicines`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_items` ADD CONSTRAINT `sale_items_prescription_item_id_fkey` FOREIGN KEY (`prescription_item_id`) REFERENCES `prescription_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_item_batch_allocations` ADD CONSTRAINT `sale_item_batch_allocations_sale_item_id_fkey` FOREIGN KEY (`sale_item_id`) REFERENCES `sale_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_item_batch_allocations` ADD CONSTRAINT `sale_item_batch_allocations_batch_id_fkey` FOREIGN KEY (`batch_id`) REFERENCES `medicine_batches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_payments` ADD CONSTRAINT `sale_payments_sale_id_fkey` FOREIGN KEY (`sale_id`) REFERENCES `sales`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_payments` ADD CONSTRAINT `sale_payments_recorded_by_user_id_fkey` FOREIGN KEY (`recorded_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_returns` ADD CONSTRAINT `sales_returns_sale_id_fkey` FOREIGN KEY (`sale_id`) REFERENCES `sales`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_returns` ADD CONSTRAINT `sales_returns_requested_by_user_id_fkey` FOREIGN KEY (`requested_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_returns` ADD CONSTRAINT `sales_returns_processed_by_user_id_fkey` FOREIGN KEY (`processed_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_return_items` ADD CONSTRAINT `sales_return_items_sales_return_id_fkey` FOREIGN KEY (`sales_return_id`) REFERENCES `sales_returns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_return_items` ADD CONSTRAINT `sales_return_items_sale_item_batch_allocation_id_fkey` FOREIGN KEY (`sale_item_batch_allocation_id`) REFERENCES `sale_item_batch_allocations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_refunds` ADD CONSTRAINT `sale_refunds_sales_return_id_fkey` FOREIGN KEY (`sales_return_id`) REFERENCES `sales_returns`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_refunds` ADD CONSTRAINT `sale_refunds_processed_by_user_id_fkey` FOREIGN KEY (`processed_by_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
