# MediPharm Pharmacy Database Design Proposal

**Work items:** BE-25 Database Design & ERD; BE-28 Indexes, Constraints & Integrity  
**Status:** Review proposal — do not implement migrations or alter existing data until approved  
**Scope:** Pharmacy Management System only

## 1. Source review and scope

This proposal uses the requested BE-25/BE-28 brief, the complete 23-page Pharmacy SRS, the Pharmacy frontend mock structures, and the current backend scaffold. SRS functional requirements FR-001–FR-125 and non-functional requirements NFR-001–NFR-030 were reviewed. It does not include restaurant, LMS, vehicle rental, clinical-system, hotel, or other-system entities.

The SRS is the functional source of truth for this proposal. The frontend mock structures are supplementary workflow clues, not proof of persisted backend behavior or policy. The design recommendations below call out where the SRS leaves implementation decisions open.

Repository observations:

- `backend/prisma/schema.prisma` currently contains only the Prisma generator and a MySQL datasource declaration. No domain models or migrations were added by this task.
- The backend uses Express 5, Prisma 7, and `@prisma/adapter-mariadb`; current API routes are placeholders apart from health checks.
- The frontend uses local mock data/state for medicines, categories, customers, prescriptions, sales, returns, batches, suppliers, purchase orders, receipts, and movements. These are useful workflow clues, not proof of persisted backend behavior.
- The current UI uses medicine codes/names/categories, prescription-required flags, batches with manufacture/expiry and quantity, stock thresholds, purchase orders and receiving, POS transactions/payments, customer purchase history, returns/refunds, employee/user screens, settings, reports, and audit-log screens.
- The customer-visible medicine flag is not present in the mock medicine shape. Add it only after confirming the rule; until then, public/customer catalogue queries must not infer visibility from the absence of the field.
- The SRS defines six user classes: Pharmacy Owner/Super Admin, Pharmacy Manager, Pharmacist, Cashier, Inventory Staff, and Customer. It requires role-based permission enforcement but does not define granular permissions or whether staff accounts can hold multiple roles.
- The SRS requires secure password recovery, stored prescription documents, unique sale transaction numbers, prescription reference numbers, batch-level expiry controls, complete stock-movement history, and transaction-safe stock updates. These are reflected in the proposed entities and controls below.

## 2. Proposed design principles

1. Use InnoDB, `utf8mb4`, UTC `DATETIME(3)` timestamps, and `DATE` for business dates and batch dates.
2. Use integer IDs internally. The proposal uses `BIGINT UNSIGNED`; serialize these IDs as strings in JSON if JavaScript precision could be exceeded. UUIDs/ULIDs are an alternative if IDs must be exposed publicly.
3. Store money as `DECIMAL(13,2)` in a defined currency, never `FLOAT`/`DOUBLE`. Store quantities as `DECIMAL(14,3)` and enforce the medicine's base unit of measure.
4. Preserve transactional history. Deactivate/cancel records instead of deleting referenced medicines, suppliers, staff, customers, sales, receipts, or prescriptions.
5. Keep batch balances as the locked operational balance and append every posted change to an immutable stock ledger in the same transaction. Reconcile balances against the ledger.
6. Store sale-time and receipt-time price/name snapshots on transaction lines. Later catalogue edits must not rewrite historical receipts or costs.
7. Derive dashboards and reports from source transactions. Do not persist duplicate KPI totals unless a separately approved caching/warehouse requirement exists.
8. Keep authorization and business validation in server services as well as database constraints. A browser/UI check is never a stock-integrity control.

## 3. Naming and type conventions

- Prisma model/property names: singular `PascalCase` models and `camelCase` properties. MySQL tables/columns: `snake_case` via `@@map`/`@map`.
- Primary keys: `id` by default; foreign keys: `<entity>Id` in Prisma / `<entity>_id` in MySQL. Tables with a natural one-to-one or join key may use the explicitly listed FK/composite PK instead of a surrogate `id`.
- Unique constraints: `uq_<table>_<columns>`; indexes: `idx_<table>_<purpose>`; checks: `chk_<table>_<rule>`; foreign keys: `fk_<table>_<column>`.
- Money: `DECIMAL(13,2)` plus `currency CHAR(3)` on transaction headers where applicable. Unit cost/price snapshots use the same exact decimal scale unless the approved currency/pricing rules require more precision.
- Quantity: `DECIMAL(14,3)`; positive quantities for transaction lines, signed movement deltas, and non-negative saleable/quarantined balance buckets.
- Required values are `NOT NULL`; optional references are nullable and explicitly called out below. Statuses should be stable code strings backed by Prisma enums or enforced `CHECK` constraints after the status lifecycle is approved.
- Common audit columns: `created_at DATETIME(3) NOT NULL`, `updated_at DATETIME(3) NOT NULL` where rows are mutable. Immutable ledger/event tables use `occurred_at`/`created_at` and do not update in place.

## 4. Entity catalogue (proposed attributes)

`id BIGINT UNSIGNED PK` is included for every entity below unless a composite key is stated. Unless marked optional, listed fields are required. Timestamps follow the convention above. Enumerated status names are proposed starter values, not SRS-confirmed wording. The baseline is one pharmacy with no `pharmacy_branches` table and no `branch_id` columns. Any branch-scoped field noted below is a future multi-branch extension only.

### Identity, roles, people, settings

`pharmacy_branches` is intentionally excluded from the initial entity set. The SRS lists multiple branches only as possible future expansion (NFR-029), not as an initial pharmacy workflow. If multi-branch operation is approved later, add `pharmacy_branches(id, branch_code, name, phone, email, address, timezone, is_active)` and branch FKs/scoped uniqueness to branch-owned records in a separately reviewed migration.

| Entity | Attributes (MySQL types) | Keys / notes |
|---|---|---|
| `users` | `username VARCHAR(80) NULL`, `email VARCHAR(254) NULL`, `password_hash VARCHAR(255)`, `display_name VARCHAR(160)`, `employee_id BIGINT UNSIGNED NULL`, `customer_id BIGINT UNSIGNED NULL`, `is_active BOOLEAN`, `last_login_at DATETIME(3) NULL` | SRS FR-001 permits login by registered email or username; require at least one identifier and make each present identifier unique after normalization. Require email for the SRS email-based password recovery unless an approved recovery channel is added. Optional unique employee/customer links. Never store raw passwords. A user must not link to both an employee and customer record. |
| `roles` | `code VARCHAR(48)`, `name VARCHAR(100)`, `description VARCHAR(500) NULL`, `is_system BOOLEAN`, `is_active BOOLEAN` | `code` unique. Seed only approved pharmacy roles. |
| `user_roles` | `user_id BIGINT UNSIGNED`, `role_id BIGINT UNSIGNED`, `assigned_by_user_id BIGINT UNSIGNED NULL`, `assigned_at DATETIME(3)` | Composite PK `(user_id, role_id)`. Model N:M assignment; enforce privileged assignment in services. |
| `user_sessions` | `user_id BIGINT UNSIGNED`, `refresh_token_hash CHAR(64)`, `created_at DATETIME(3)`, `expires_at DATETIME(3)`, `revoked_at DATETIME(3) NULL`, `last_used_at DATETIME(3) NULL` | Unique token hash; index `(user_id, expires_at)`. Optional if refresh/session revocation is required. Never persist a raw bearer token. Stateless access JWTs need not be stored. |
| `password_reset_tokens` | `user_id BIGINT UNSIGNED`, `token_hash CHAR(64)`, `created_at DATETIME(3)`, `expires_at DATETIME(3)`, `used_at DATETIME(3) NULL`, `revoked_at DATETIME(3) NULL` | Recommended persistence for SRS FR-008 secure forgotten-password recovery. Unique token hash; short expiry and one-time use enforced by the service. Store no raw reset token. Could be omitted if a separately approved external recovery service owns this flow. |
| `employees` | `employee_number VARCHAR(40)`, `first_name VARCHAR(100)`, `last_name VARCHAR(100)`, `email VARCHAR(254) NULL`, `phone VARCHAR(32) NULL`, `job_title VARCHAR(100) NULL`, `hire_date DATE NULL`, `status VARCHAR(24)` | `employee_number` unique in the one-pharmacy baseline. Add branch-scoped uniqueness only with multi-branch support. Account is optional; employee record is not a role. |
| `customers` | `customer_number VARCHAR(40)`, `name VARCHAR(160)`, `phone VARCHAR(32) NULL`, `email VARCHAR(254) NULL`, `address VARCHAR(500) NULL`, `notes TEXT NULL`, `status VARCHAR(24)` | `customer_number` unique; email is not unique unless SRS requires one account per email. Keep sensitive notes access-controlled. |
| `system_settings` | `setting_key VARCHAR(100)`, `setting_value JSON`, `updated_by_user_id BIGINT UNSIGNED NULL` | `setting_key` unique. Do not put secrets in this table; use deployment secrets. Consider a typed branch settings table for frequently queried settings. |
| `audit_logs` | `actor_user_id BIGINT UNSIGNED NULL`, `actor_display_snapshot VARCHAR(160) NULL`, `action VARCHAR(80)`, `entity_type VARCHAR(80)`, `entity_id VARCHAR(80)`, `occurred_at DATETIME(3)`, `request_id VARCHAR(80) NULL`, `before_data JSON NULL`, `after_data JSON NULL`, `metadata JSON NULL` | Append-only. `actor_user_id` may become null if a user is removed; snapshot supports historical attribution. Generic entity reference is intentionally not a polymorphic FK. |

### Medicine, batches, inventory and alerts

| Entity | Attributes (MySQL types) | Keys / notes |
|---|---|---|
| `medicine_categories` | `name VARCHAR(100)`, `description VARCHAR(500) NULL`, `is_active BOOLEAN`, `sort_order INT UNSIGNED` | Unique `name` with the selected case-insensitive collation if categories are global. Prefer deactivate over delete. |
| `medicines` | `code VARCHAR(48)`, `name VARCHAR(200)`, `category_id BIGINT UNSIGNED`, `description TEXT NULL`, `manufacturer VARCHAR(160)`, `generic_name VARCHAR(200) NULL`, `active_ingredient VARCHAR(200) NULL`, `strength VARCHAR(80) NULL`, `dosage_form VARCHAR(60) NULL`, `base_unit VARCHAR(24)`, `selling_price DECIMAL(13,2)`, `reorder_level DECIMAL(14,3)`, `prescription_required BOOLEAN`, `customer_visible BOOLEAN NULL`, `is_active BOOLEAN` | `code` unique. `manufacturer`, `description`, and `reorder_level` are explicit SRS FR-021 fields. `customer_visible` is a proposed nullable policy field only if customer catalogue visibility is configurable; a null/absent value must not silently mean visible. |
| `medicine_batches` | `medicine_id BIGINT UNSIGNED`, `batch_number VARCHAR(80)`, `manufactured_on DATE`, `expiry_date DATE`, `status VARCHAR(24)`, `created_by_user_id BIGINT UNSIGNED` | Unique `(medicine_id, batch_number)` for the initial single-pharmacy scope. Add `branch_id` to key and row only if multi-branch operation is approved. Check manufacture date <= expiry date. Do not store one batch purchase price here: receipt item costs are the source of actual acquisition cost. Retain expired/removed batch and movement records (FR-031). |
| `batch_stock` | `batch_id BIGINT UNSIGNED`, `quantity_saleable DECIMAL(14,3)`, `quantity_quarantined DECIMAL(14,3)`, `version INT UNSIGNED`, `updated_at DATETIME(3)` | `batch_id` is both PK and FK. Lock and update balances only with corresponding ledger movements in the same transaction; both buckets must be non-negative. This allows returned stock to be recorded without making it immediately saleable. |
| `stock_movements` | `batch_id BIGINT UNSIGNED`, `movement_type VARCHAR(32)`, `stock_bucket VARCHAR(16)`, `quantity_delta DECIMAL(14,3)`, `quantity_before DECIMAL(14,3)`, `quantity_after DECIMAL(14,3)`, `occurred_at DATETIME(3)`, `actor_user_id BIGINT UNSIGNED`, `goods_receipt_item_id BIGINT UNSIGNED NULL`, `sale_batch_allocation_id BIGINT UNSIGNED NULL`, `sales_return_item_id BIGINT UNSIGNED NULL`, `stock_adjustment_item_id BIGINT UNSIGNED NULL`, `note VARCHAR(500) NULL` | Signed delta applies to the named saleable/quarantined bucket. Check after = before + delta and after >= 0. Exactly one source FK must be non-null (database `CHECK`); each source FK gets a separate unique nullable index to allow at most one posted movement per source line. Opening balances use a stock adjustment item. |
| `inventory_alerts` | `alert_type VARCHAR(32)`, `medicine_id BIGINT UNSIGNED`, `batch_id BIGINT UNSIGNED NULL`, `dedupe_key VARCHAR(191)`, `status VARCHAR(24)`, `detected_at DATETIME(3)`, `acknowledged_by_user_id BIGINT UNSIGNED NULL`, `acknowledged_at DATETIME(3) NULL`, `resolved_at DATETIME(3) NULL` | Unique dedupe key; use only if alert acknowledgement/history is required. Conditions can otherwise be computed from thresholds/balances and batch expiry. |

### Suppliers, purchase orders and receiving

| Entity | Attributes (MySQL types) | Keys / notes |
|---|---|---|
| `suppliers` | `supplier_code VARCHAR(40)`, `name VARCHAR(160)`, `contact_name VARCHAR(160) NULL`, `phone VARCHAR(32) NULL`, `email VARCHAR(254) NULL`, `address VARCHAR(500) NULL`, `registration_number VARCHAR(80) NULL`, `status VARCHAR(24)` | `supplier_code` unique; optional registration number unique if legally/business-wise unique. |
| `purchase_orders` | `po_number VARCHAR(48)`, `supplier_id BIGINT UNSIGNED`, `order_date DATE`, `expected_date DATE NULL`, `status VARCHAR(24)`, `created_by_user_id BIGINT UNSIGNED`, `approved_by_user_id BIGINT UNSIGNED NULL`, `approved_at DATETIME(3) NULL`, `notes TEXT NULL`, `currency CHAR(3)`, `subtotal DECIMAL(13,2)`, `tax_amount DECIMAL(13,2)`, `total_amount DECIMAL(13,2)` | `po_number` unique in the one-pharmacy baseline. Totals are snapshots reconciled to lines. |
| `purchase_order_items` | `purchase_order_id BIGINT UNSIGNED`, `line_number SMALLINT UNSIGNED`, `medicine_id BIGINT UNSIGNED`, `ordered_quantity DECIMAL(14,3)`, `unit_cost DECIMAL(13,2)`, `tax_rate DECIMAL(7,4)`, `line_total DECIMAL(13,2)` | Unique `(purchase_order_id, line_number)`. Cumulative received quantity is derived from posted receipt items, not manually trusted. |
| `goods_receipts` | `receipt_number VARCHAR(48)`, `purchase_order_id BIGINT UNSIGNED`, `supplier_delivery_number VARCHAR(80) NULL`, `received_at DATETIME(3)`, `received_by_user_id BIGINT UNSIGNED`, `status VARCHAR(24)`, `notes TEXT NULL` | `receipt_number` unique; optionally unique `(purchase_order_id, supplier_delivery_number)`. Only a posted receipt changes stock. |
| `goods_receipt_items` | `goods_receipt_id BIGINT UNSIGNED`, `line_number SMALLINT UNSIGNED`, `purchase_order_item_id BIGINT UNSIGNED`, `medicine_batch_id BIGINT UNSIGNED`, `received_quantity DECIMAL(14,3)`, `actual_unit_cost DECIMAL(13,2)` | Unique `(goods_receipt_id, line_number)`; item must match PO medicine and batch medicine. This is the authoritative actual cost for this received quantity. `medicine_batches` can be received at different costs on different receipts; any batch valuation is derived under an approved costing policy. |
| `purchase_order_status_history` | `purchase_order_id BIGINT UNSIGNED`, `from_status VARCHAR(24) NULL`, `to_status VARCHAR(24)`, `changed_by_user_id BIGINT UNSIGNED`, `changed_at DATETIME(3)`, `note VARCHAR(500) NULL` | Append-only status events to satisfy FR-091/FR-095. Create the initial status event with the PO; each valid transition writes one event in the same transaction. |

### Prescriptions, sales, billing, returns/refunds

| Entity | Attributes (MySQL types) | Keys / notes |
|---|---|---|
| `prescriptions` | `customer_id BIGINT UNSIGNED`, `reference_number VARCHAR(64)`, `prescribed_on DATE`, `expires_on DATE NULL`, `prescriber_name VARCHAR(160)`, `prescriber_registration VARCHAR(80) NULL`, `status VARCHAR(24)`, `created_by_user_id BIGINT UNSIGNED`, `reviewed_by_user_id BIGINT UNSIGNED NULL`, `reviewed_at DATETIME(3) NULL`, `verification_notes TEXT NULL` | `reference_number` unique. Prescription uploads use the separate `prescription_documents` child entity. Customer relation is required for recorded customer prescription details; if anonymous prescription sales are allowed, this needs an explicit nullable-customer rule. |
| `prescription_documents` | `prescription_id BIGINT UNSIGNED`, `storage_key VARCHAR(500)`, `original_filename VARCHAR(255)`, `content_type VARCHAR(120)`, `uploaded_by_user_id BIGINT UNSIGNED`, `uploaded_at DATETIME(3)` | Metadata for one or more uploaded prescription documents (FR-050); binary objects live in approved file storage. Restrict access and define retention. |
| `prescription_items` | `prescription_id BIGINT UNSIGNED`, `line_number SMALLINT UNSIGNED`, `medicine_id BIGINT UNSIGNED`, `prescribed_quantity DECIMAL(14,3)`, `dosage_instructions VARCHAR(500)`, `duration_days SMALLINT UNSIGNED NULL`, `notes VARCHAR(500) NULL` | Unique `(prescription_id, line_number)`. Do not store a separately editable remaining quantity. Calculate `prescribed_quantity - SUM(quantity on non-void sale items linked to this item)`; serialize dispensing by locking this prescription item before checking/inserting sale lines. |
| `sales` | `sale_number VARCHAR(48)`, `invoice_number VARCHAR(48)`, `customer_id BIGINT UNSIGNED NULL`, `customer_name_snapshot VARCHAR(160) NULL`, `cashier_user_id BIGINT UNSIGNED`, `status VARCHAR(24)`, `sold_at DATETIME(3)`, `currency CHAR(3)`, `subtotal DECIMAL(13,2)`, `discount_amount DECIMAL(13,2)`, `tax_amount DECIMAL(13,2)`, `total_amount DECIMAL(13,2)`, `notes VARCHAR(500) NULL`, `idempotency_key VARCHAR(100) NULL` | Unique `sale_number`, unique `invoice_number`; unique idempotency key in the one-pharmacy baseline. `status` is transaction lifecycle, not payment status. |
| `sale_items` | `sale_id BIGINT UNSIGNED`, `line_number SMALLINT UNSIGNED`, `medicine_id BIGINT UNSIGNED`, `prescription_item_id BIGINT UNSIGNED NULL`, `medicine_code_snapshot VARCHAR(48)`, `medicine_name_snapshot VARCHAR(200)`, `quantity DECIMAL(14,3)`, `unit_price DECIMAL(13,2)`, `discount_amount DECIMAL(13,2)`, `tax_amount DECIMAL(13,2)`, `line_total DECIMAL(13,2)` | Unique `(sale_id, line_number)`. Check positive quantity/non-negative values; verify line totals and prescription medicine match in service. |
| `sale_item_batch_allocations` | `sale_item_id BIGINT UNSIGNED`, `batch_id BIGINT UNSIGNED`, `quantity DECIMAL(14,3)` | Unique `(sale_item_id, batch_id)`. Sum allocation quantity must equal sale-line quantity; transaction-level rule. Saleable batch must match the sale-line medicine and not be expired. Add a cost-of-goods snapshot only if an approved costing policy requires it. |
| `sale_payments` | `sale_id BIGINT UNSIGNED`, `payment_method VARCHAR(24)`, `amount DECIMAL(13,2)`, `status VARCHAR(24)`, `reference VARCHAR(120) NULL`, `received_at DATETIME(3) NULL`, `recorded_by_user_id BIGINT UNSIGNED` | Multiple rows support split/partial payments. Do not imply card processing exists unless an integration is approved. |
| `sales_returns` | `return_number VARCHAR(48)`, `sale_id BIGINT UNSIGNED`, `status VARCHAR(24)`, `reason VARCHAR(500)`, `requested_by_user_id BIGINT UNSIGNED`, `processed_by_user_id BIGINT UNSIGNED NULL`, `requested_at DATETIME(3)`, `processed_at DATETIME(3) NULL` | `return_number` unique. Use pending/approved/rejected/processed codes after workflow confirmation. |
| `sales_return_items` | `sales_return_id BIGINT UNSIGNED`, `sale_item_batch_allocation_id BIGINT UNSIGNED`, `quantity DECIMAL(14,3)`, `disposition VARCHAR(24)`, `refund_amount DECIMAL(13,2)` | Positive qty <= sold less previous accepted returns. `disposition` controls restock/quarantine/dispose; only accepted restock quantity increases saleable balance. |
| `sale_refunds` | `sales_return_id BIGINT UNSIGNED`, `payment_method VARCHAR(24)`, `amount DECIMAL(13,2)`, `status VARCHAR(24)`, `reference VARCHAR(120) NULL`, `processed_by_user_id BIGINT UNSIGNED`, `processed_at DATETIME(3)` | Sum refunds cannot exceed approved refundable amount. A refund is not a negative sale payment without a linked return. |

### Controlled stock adjustments

| Entity | Attributes (MySQL types) | Keys / notes |
|---|---|---|
| `stock_adjustments` | `adjustment_number VARCHAR(48)`, `reason VARCHAR(500)`, `status VARCHAR(24)`, `created_by_user_id BIGINT UNSIGNED`, `approved_by_user_id BIGINT UNSIGNED NULL`, `created_at DATETIME(3)`, `approved_at DATETIME(3) NULL` | `adjustment_number` unique. Approval policy/threshold requires confirmation. |
| `stock_adjustment_items` | `stock_adjustment_id BIGINT UNSIGNED`, `batch_id BIGINT UNSIGNED`, `stock_bucket VARCHAR(16)`, `system_quantity DECIMAL(14,3)`, `counted_quantity DECIMAL(14,3)`, `quantity_delta DECIMAL(14,3)` | Unique `(stock_adjustment_id, batch_id, stock_bucket)`. Delta must equal counted minus locked system quantity. Posting writes exactly one movement for this source line and bucket. |

### Stock movement source integrity

Every posted `stock_movements` row must have exactly one source FK set: `goods_receipt_item_id`, `sale_batch_allocation_id`, `sales_return_item_id`, or `stock_adjustment_item_id`. Enforce the exact-one rule with a database `CHECK` over the four `IS NOT NULL` predicates and a second `CHECK` that `movement_type` matches the populated source type (receipt, sale, return, or adjustment). Each nullable source FK has its own `UNIQUE` index; MySQL permits multiple nulls in a unique index, so each real source line can post at most one movement while unrelated movements remain possible. The FK proves the source exists; service validation proves source/batch, source quantity, status, and `stock_bucket` agree. Create the source posting, balance update, and movement insert in one transaction. Retried requests are protected by the unique source constraint plus the sale/receipt/adjustment idempotency or unique document number. Draft or rejected source rows do not write movements. Opening balances are represented as an approved adjustment source, never as an unreferenced movement.

## 5. Relationship and cardinality summary

- A customer record may exist without a login. A customer portal account is represented by one `users.customer_id` value; that FK is nullable and unique, so one account maps to zero-or-one customer and each customer has zero-or-one account. Enable a login for a customer only when the customer role/portal is enabled. Employee accounts follow the same optional one-to-one pattern. A user may not link to both employee and customer.
- A `user` has zero-or-many `user_roles`, sessions, password-reset tokens, and audit events. A role has zero-or-many assignments. `assigned_by_user_id` also points to `users`.
- A category has zero-or-many medicines; each medicine has exactly one category. One medicine has zero-or-many batches, purchase-order items, prescription items, sale items, and alerts. Each batch has exactly one stock balance and zero-or-many movements and allocations.
- A supplier has zero-or-many purchase orders. A purchase order has zero-or-many items, receipts, and status-history events; an item belongs to one PO and can be fulfilled by zero-or-many receipt items. A receipt has one-or-more lines when posted, but draft receipts can be empty. Each receipt item points to one PO item and one batch.
- A customer has zero-or-many prescriptions and sales. A prescription has zero-or-many documents/items while draft; its items and documents each belong to exactly one prescription. Each prescription item references exactly one medicine.
- A sale may have no customer (walk-in) or one customer; a customer can have many sales. A sale has zero-or-many items/payments while in progress; completion requires at least one sale item. Each sale item points to one medicine, optionally one prescription item, and zero-or-many batch allocations while draft; posted lines require allocation quantity to equal line quantity.
- A prescription item may be dispensed by zero-or-many sale items. Partial dispensing is supported by summing linked, non-void sale-item quantities; a transaction locks the prescription item before checking remaining quantity and inserting the next sale line.
- A sale has zero-or-many returns; a return has one-or-more return items when processed and zero-or-many refunds. A return item points to exactly one sold batch allocation.
- A stock adjustment has zero-or-many items while draft and one-or-more items when posted. Each receipt item, sale allocation, return item, or adjustment item may have zero-or-one stock movement (unique source FK); exactly one of those four source FKs is set on every stock movement.

## 6. Mermaid ERD

The diagram represents the single-pharmacy baseline. Relationship endpoints follow the FKs in the catalogue. Header-to-line relationships are shown as optional-many because draft headers may be empty; service rules require lines before posting/completion.

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : assigned
  ROLES ||--o{ USER_ROLES : grants
  USERS o|--o{ USER_ROLES : assigns
  USERS ||--o{ USER_SESSIONS : opens
  USERS ||--o{ PASSWORD_RESET_TOKENS : requests
  EMPLOYEES o|--o| USERS : account_for
  CUSTOMERS o|--o| USERS : account_for
  USERS o|--o{ SYSTEM_SETTINGS : updates
  USERS o|--o{ AUDIT_LOGS : acts

  MEDICINE_CATEGORIES ||--o{ MEDICINES : classifies
  USERS ||--o{ MEDICINE_BATCHES : records
  MEDICINES ||--o{ MEDICINE_BATCHES : has
  MEDICINE_BATCHES ||--|| BATCH_STOCK : balance
  MEDICINE_BATCHES ||--o{ STOCK_MOVEMENTS : records
  USERS ||--o{ STOCK_MOVEMENTS : performs
  MEDICINES ||--o{ INVENTORY_ALERTS : triggers
  MEDICINE_BATCHES o|--o{ INVENTORY_ALERTS : expiry_alert
  USERS o|--o{ INVENTORY_ALERTS : acknowledges

  SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
  USERS ||--o{ PURCHASE_ORDERS : creates
  USERS o|--o{ PURCHASE_ORDERS : approves
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : contains
  MEDICINES ||--o{ PURCHASE_ORDER_ITEMS : ordered
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_STATUS_HISTORY : changes
  USERS ||--o{ PURCHASE_ORDER_STATUS_HISTORY : records
  PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : receives
  USERS ||--o{ GOODS_RECEIPTS : receives_by
  GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : contains
  PURCHASE_ORDER_ITEMS ||--o{ GOODS_RECEIPT_ITEMS : fulfills
  MEDICINE_BATCHES ||--o{ GOODS_RECEIPT_ITEMS : assigned_to

  CUSTOMERS ||--o{ PRESCRIPTIONS : owns
  USERS ||--o{ PRESCRIPTIONS : creates
  USERS o|--o{ PRESCRIPTIONS : reviews
  PRESCRIPTIONS ||--o{ PRESCRIPTION_DOCUMENTS : includes
  USERS ||--o{ PRESCRIPTION_DOCUMENTS : uploads
  PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : includes
  MEDICINES ||--o{ PRESCRIPTION_ITEMS : specifies

  CUSTOMERS o|--o{ SALES : customer_for
  USERS ||--o{ SALES : cashier
  SALES ||--o{ SALE_ITEMS : contains
  MEDICINES ||--o{ SALE_ITEMS : sold
  PRESCRIPTION_ITEMS o|--o{ SALE_ITEMS : dispensed_against
  SALE_ITEMS ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : allocated
  MEDICINE_BATCHES ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : sourced_from
  SALES ||--o{ SALE_PAYMENTS : paid_by
  USERS ||--o{ SALE_PAYMENTS : records
  SALES ||--o{ SALES_RETURNS : has
  USERS ||--o{ SALES_RETURNS : requests
  USERS o|--o{ SALES_RETURNS : processes
  SALES_RETURNS ||--o{ SALES_RETURN_ITEMS : contains
  SALE_ITEM_BATCH_ALLOCATIONS ||--o{ SALES_RETURN_ITEMS : returns
  SALES_RETURNS ||--o{ SALE_REFUNDS : refunded_by
  USERS ||--o{ SALE_REFUNDS : processes

  STOCK_ADJUSTMENTS ||--o{ STOCK_ADJUSTMENT_ITEMS : contains
  USERS ||--o{ STOCK_ADJUSTMENTS : creates
  USERS o|--o{ STOCK_ADJUSTMENTS : approves
  MEDICINE_BATCHES ||--o{ STOCK_ADJUSTMENT_ITEMS : adjusts
  GOODS_RECEIPT_ITEMS ||--o| STOCK_MOVEMENTS : source_receipt
  SALE_ITEM_BATCH_ALLOCATIONS ||--o| STOCK_MOVEMENTS : source_sale
  SALES_RETURN_ITEMS ||--o| STOCK_MOVEMENTS : source_return
  STOCK_ADJUSTMENT_ITEMS ||--o| STOCK_MOVEMENTS : source_adjustment
```

## 7. Indexes and unique constraints (BE-28)

In addition to PK indexes and indexes required for all FK lookups, propose:

| Table | Index / constraint | Purpose |
|---|---|---|
| `users` | `UNIQUE uq_users_email (email)`; `UNIQUE uq_users_username (username)` | Login by either SRS-supported identifier; normalize/case-fold before insert. At least one of email/username must be present. |
| `roles` | `UNIQUE uq_roles_code (code)` | Stable role key. |
| `user_roles` | PK `(user_id, role_id)`, index `(role_id, user_id)` | Prevent duplicate assignment and support reverse lookup. |
| `medicine_categories` | `UNIQUE uq_medicine_categories_name (name)` under the selected case-insensitive collation | Avoid duplicate category labels if global. |
| `medicines` | `UNIQUE uq_medicines_code (code)`; `INDEX idx_medicines_category_active (category_id, is_active)`; optional `FULLTEXT idx_medicines_search (name, generic_name, active_ingredient)` | Required medicine code and catalogue lookups. Use exact match indexes for code; confirm full-text behavior/collation. |
| `medicine_batches` | `UNIQUE uq_batches_medicine_number (medicine_id, batch_number)`; `INDEX idx_batches_expiry (expiry_date, status)`; `INDEX idx_batches_medicine_expiry (medicine_id, expiry_date)` | Batch uniqueness, FEFO selection, expiry monitoring. |
| `stock_movements` | `INDEX idx_movements_batch_time (batch_id, occurred_at)`; `INDEX idx_movements_time (occurred_at)`; one unique nullable index for each of the four source FKs | Reconciliation, batch history, reports, and at-most-once posting by source. |
| `inventory_alerts` | `UNIQUE uq_alert_dedupe_key (dedupe_key)`; `INDEX idx_alerts_status_time (status, detected_at)` | Avoid duplicate alerts and filter open alerts. |
| `purchase_order_status_history` | `INDEX idx_po_history_order_time (purchase_order_id, changed_at)` | Reconstruct PO lifecycle and support FR-095 history. |
| `prescription_items` | `UNIQUE uq_prescription_item_line (prescription_id, line_number)`; `INDEX idx_prescription_item_medicine (medicine_id)` | Prescription line lookup and safe dispensing checks. |
| `prescriptions` | `UNIQUE uq_prescriptions_reference (reference_number)`; `INDEX idx_prescriptions_customer_date (customer_id, prescribed_on)`; `INDEX idx_prescriptions_status_date (status, prescribed_on)` | Required reference uniqueness and queue/history retrieval. |
| `sales` | `UNIQUE uq_sales_number (sale_number)`; `UNIQUE uq_sales_invoice (invoice_number)`; `INDEX idx_sales_date (sold_at)`; `INDEX idx_sales_customer_date (customer_id, sold_at)`; `INDEX idx_sales_status_date (status, sold_at)` | Required unique sale number; sale/date reports and customer history. |
| `sale_items` | `INDEX idx_sale_items_medicine (medicine_id, sale_id)` | Sales by medicine and prescription checks. |
| `sale_item_batch_allocations` | `UNIQUE uq_sale_allocation_line_batch (sale_item_id, batch_id)`; `INDEX idx_sale_allocations_batch (batch_id)` | Avoid duplicate allocations on one line and support return/ledger lookups. |
| `sale_payments` | `INDEX idx_sale_payments_sale_status (sale_id, status)` | Payment reconciliation. |
| `sales_returns` | `UNIQUE uq_sales_returns_number (return_number)`; `INDEX idx_returns_sale_status (sale_id, status)` | Return lookup and refund cap checks. |
| `purchase_orders` | `UNIQUE uq_po_number (po_number)`; `INDEX idx_po_supplier_date (supplier_id, order_date)`; `INDEX idx_po_status_date (status, order_date)` | Supplier history and receiving queues. |
| `goods_receipts` | `UNIQUE uq_goods_receipt_number (receipt_number)`; `INDEX idx_receipts_po_date (purchase_order_id, received_at)` | Receipt identity/history. |
| `audit_logs` | `INDEX idx_audit_actor_time (actor_user_id, occurred_at)`; `INDEX idx_audit_entity_time (entity_type, entity_id, occurred_at)` | User and entity audit trails. |

Do not add an index to every column. Validate index selectivity and query plans against real workload/data volume. Check MySQL version: enforced `CHECK` constraints require MySQL 8.0.16+; the MariaDB adapter does not itself imply that server version.

## 8. Referential actions and deletion policy

- Use `ON DELETE RESTRICT` for medicines, batches, customers, suppliers, employees, prescriptions, sales, purchase orders, receipt lines, return lines, and posted stock records. Archive/deactivate/cancel instead.
- Use `ON DELETE CASCADE` only for pure join/child rows that have no independent history (e.g. `user_roles` when an account is purged under an approved retention process; never for posted transaction lines). Prefer soft deactivation in normal operations.
- Use `ON DELETE SET NULL` for optional actor references in audit/session metadata where retaining the record is required. Keep an actor snapshot in the immutable audit event if policy requires historical attribution.
- Do not cascade deletion from a medicine or batch into stock or sales history. Do not hard-delete an approved/posted purchase order, receipt, sale, payment, prescription, or return.
- Cross-row invariants (sum of allocations, cumulative receipts/returns, payment totals, source/batch/medicine consistency) cannot be guaranteed by ordinary FK constraints alone. Enforce transactionally in service code, with optional triggers only after the team approves their operational implications.

## 9. Integrity and concurrent stock transaction guidelines

### POS sale (prevent overselling and expired stock)

1. Require a unique client/server-generated idempotency key and a unique sale/invoice number. Duplicate requests return the already-created sale instead of posting stock twice.
2. Validate active medicine, quantity/base unit, approved prescription/remaining dispense where applicable, price/discount/tax calculation, and role permission on the server.
3. Start an InnoDB transaction. For every requested medicine, choose eligible batches by FEFO (`expiry_date ASC`, deterministic ID tie-break), excluding expired, inactive, quarantined, or otherwise unsaleable lots.
4. Lock every relevant `batch_stock` row with `SELECT ... FOR UPDATE` (or Prisma raw query with bound parameters) in deterministic medicine/expiry/batch-ID order to reduce deadlocks. Re-read current balances after locks; do not trust a prior UI/dashboard read.
5. Allocate quantities across locked batches. Reject and roll back if eligible `quantity_saleable` is insufficient. Never let either stock bucket become negative. Revalidate expiry against the server's current business date/timezone immediately before commit.
6. Insert sale header, sale lines, batch allocations, successful/pending payment rows, and stock movement rows; decrement balances and increment `version`. Verify sum of batch allocations equals each line quantity, all line/header totals reconcile, and payment state is internally consistent.
7. Commit all sale, inventory, and payment records atomically. If any operation fails, roll back all changes. Retry only recognized deadlocks/serialization conflicts, retrying the complete idempotent transaction with a bounded retry count.

`UPDATE batch_stock SET quantity_saleable = quantity_saleable - ?, version = version + 1 WHERE batch_id = ? AND quantity_saleable >= ? AND version = ?` is an additional defensive compare-and-swap pattern; require exactly one affected row. Keep it inside the encompassing transaction with the movement insert.

### Prescription partial dispensing

For a prescription item, compute remaining quantity as `prescribed_quantity - SUM(sale_items.quantity)` for linked sale items whose parent sale is completed and not voided. Never persist and independently edit a `remaining_quantity` value. During a sale, lock the prescription item row first, compute the sum while holding the lock, validate that requested quantity is positive and does not exceed remaining quantity, then create the sale item and complete the sale in the same transaction. This serializes competing dispensing requests. If a sale is cancelled/voided, its lines do not count; an accepted return does not automatically restore prescription allowance unless the product owner approves that policy. Pending external payment authorization needs a separate reservation/expiry design and is not covered by this baseline.

### Purchase order and stock receiving

1. Receive only against an eligible PO (draft/submitted/approved transitions must be defined). Lock PO and affected PO-item rows.
2. Validate supplier/medicine match, positive received quantity, actual cost, expiry/manufacture dates, and cumulative received quantity. Reject over-receipt unless an explicit permission/approval policy allows it.
3. Create/reuse a medicine/batch-number record and reject inconsistent expiry/manufacture details for the same batch key.
4. In one transaction insert receipt and receipt lines, increase each batch balance, insert `RECEIPT` movements, and update PO status from the resulting posted receipts. A draft receipt must not affect stock.

### Stock adjustments

1. Record actor, reason, batch, system quantity snapshot, counted quantity and delta. Require approval for the approved thresholds/reasons.
2. Lock balance rows and compare the stored version/current quantity with the adjustment snapshot. Reject stale counts or require explicit recount/reapproval.
3. Post the balance change and one adjustment movement atomically. Zero/negative resultant stock and expired/quarantined lot adjustments follow explicit policy.

### Returns/refunds

1. Lock the sale and its relevant batch-allocation rows. Compute each line's remaining returnable quantity as sold quantity minus accepted/processed prior returns.
2. Enforce returned quantity <= remaining quantity; do not trust a stale UI calculation. Require an approved return reason and disposition.
3. Record refund authorization/status separately from stock disposition. Refund amount must not exceed the remaining captured payment/refundable value after prior refunds.
4. For restock disposition only, validate condition, lot identity, and expiry; add only the approved restock quantity to the original or explicitly selected batch and write a return movement in the same transaction. Quarantined/disposed units do not increase saleable stock.

### Cross-cutting controls

- Keep transactions short; never call a payment gateway, send mail, or wait for user input while holding stock locks. External payment integration, if later approved, needs an idempotent payment state machine/outbox or equivalent, not an assumed single database transaction.
- Use parameterized Prisma calls. Bound deadlock retries and log request/idempotency IDs. Never swallow a failed ledger insert after a balance update.
- Store monetary snapshots in the transaction currency. Define rounding at line and document levels; use decimal arithmetic in the service layer, not JS binary floating arithmetic.
- Reconciliation job/report: compare each batch/bucket balance with its opening/posted movement sum, compare sale header totals with lines and payments/refunds, and compare PO received totals with receipt lines. Alert on mismatches; never silently repair them.
- Use soft-deactivation and role checks for employees/users. Add audit events for role changes, medicine/batch adjustments, receipt posting, sale void/return/refund, and security-sensitive settings.

## 10. Module-to-entity coverage

| Module | Proposed persisted entities / source of derived data |
|---|---|
| Authentication and roles | `users`, `roles`, `user_roles`, optional `user_sessions`; password hash only. |
| Dashboard | Derived query over sales/payments, batch balances/expiry, POs/receipts, and alerts; no duplicate dashboard fact table. |
| Categories and medicines | `medicine_categories`, `medicines`; `customer_visible` awaits SRS confirmation. |
| Batch and expiry | `medicine_batches`, `batch_stock`, `stock_movements`, `inventory_alerts`. |
| Inventory and stock | `batch_stock`, `stock_movements`, `medicines.reorder_level`, `stock_adjustments`, `stock_adjustment_items`. |
| Customers | `customers`, optional customer-linked `users`; sales and prescription history. |
| Prescriptions | `prescriptions`, `prescription_items`; sale item links for dispensing. |
| POS and sales | `sales`, `sale_items`, `sale_item_batch_allocations`, `sale_payments`. |
| Billing and payments | Sale totals/snapshots, `sale_payments`; receipt can be rendered from persisted sale. |
| Sales returns/refunds | `sales_returns`, `sales_return_items`, `sale_refunds`; linked to original sale and batch allocations. |
| Suppliers | `suppliers`. |
| Purchase orders/receiving | `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`. |
| Low stock/expiry alerts | `medicines.reorder_level` and batch balances; derived conditions plus `inventory_alerts` for acknowledgement/history. |
| Employees | `employees`, optional linked `users`, `roles`/`user_roles`. |
| Reports | Aggregate queries over sales, sale items/payments/refunds, receipts, and stock movements. |
| Settings/audit | `system_settings`, `audit_logs`; branch settings may become a typed table after requirements review. |

## 11. SRS traceability and design impact

This summary maps the complete SRS functional scope (FR-001–FR-125) to the proposed persistence model. Dashboard totals, reports, alerts and receipts are generally derived from persisted operational records rather than stored as duplicate facts.

| SRS section / requirements | Design coverage |
|---|---|
| FR-001–FR-008 Authentication and roles | `users`, `roles`, `user_roles`, optional `user_sessions`, and proposed `password_reset_tokens`; password hashes only. Role details are specified in the SRS overview (Super Admin, Manager, Pharmacist, Cashier, Inventory Staff, Customer); exact permission matrix remains open. |
| FR-009–FR-016 Dashboard | Derived queries over medicines, sales, customers, batches, receipts/POs, medicine reorder levels and alerts. Recent activity derives from business records/audit events. |
| FR-017–FR-024 Categories and medicines | `medicine_categories`, `medicines`; include name, code, category, description, manufacturer, selling price, reorder level, active state. Customer visibility remains an explicit unresolved policy because the SRS only says customer access is enabled where applicable. |
| FR-025–FR-031 Batch and expiry | `medicine_batches`, `batch_stock`, `stock_movements`; retain expired and removed stock history; prevent expired batches from sale. |
| FR-032–FR-039 Inventory | `batch_stock`, `stock_movements`, `medicines.reorder_level`, `stock_adjustments`, `stock_adjustment_items`; sales/receipts post stock movements atomically and manual adjustments require a reason. |
| FR-040–FR-046 Customers | `customers`, optional linked `users`, `sales`; supports contact details, search, deactivation and purchase history. |
| FR-047–FR-054 Prescriptions | `prescriptions`, `prescription_items`, sale-line prescription links; unique prescription reference, customer/prescriber/date details, document key, reviewing pharmacist and future lookup. |
| FR-055–FR-066 POS and sales | `sales`, `sale_items`, `sale_item_batch_allocations`; unique sale number, optional customer link, cashier, multiple lines, sale snapshots, completed-sale history, stock checks and batch allocation. |
| FR-067–FR-073 Billing and payments | Sale snapshots/totals plus `sale_payments`; multiple configured payment methods, payment records, overpayment/change representation, and receipt rendering from completed sales. External payment processing is not assumed. |
| FR-074–FR-079 Returns/refunds | `sales_returns`, `sales_return_items`, `sale_refunds`; original-sale linkage, item/reason/date, policy-approved refund and disposition-dependent stock effects. |
| FR-080–FR-085 Suppliers | `suppliers` and linked `purchase_orders` for supplier history, contact fields and activation. |
| FR-086–FR-095 PO/receiving | `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`, batches and movements; order lifecycle, received quantity, lot/expiry data and posted stock history. |
| FR-096–FR-101 Low stock/expiry alerts | `medicines.reorder_level`, batches/balances, derived alerts; `inventory_alerts` supports acknowledgement/history and actions. |
| FR-102–FR-107 Employees | `employees`, optional user links and role assignments; job/contact/employment status and activation. |
| FR-108–FR-118 Reporting | Aggregate queries over sale headers/items/payments/refunds, purchase/receipt records, batches and stock movements; date-range filtering and export/printing occur in application layer. |
| FR-119–FR-125 Settings/audit | `system_settings`, `audit_logs`; pharmacy and receipt settings, actor attribution, auditable medicine/stock/sale/purchase operations and restricted access. |
| NFR-001–NFR-030 | Indexed query paths and normalized transaction tables support retrieval/concurrency/scale; atomic transaction guidance addresses incomplete stock updates; role authorization, protected sensitive data, validation, backups and retention remain application/deployment responsibilities. Multi-branch support is a future-expansion requirement, not a confirmed initial operational need. |

The review found no missing top-level SRS module. These catalogue items are optional or implementation support rather than standalone SRS business entities: `user_sessions` is only needed for persistent/revocable sessions; `customer_visible` is only needed if catalogue visibility is configurable; `inventory_alerts` is only needed if alerts must retain acknowledgement/history (otherwise derive conditions); `batch_stock` is an operational balance projection maintained with the movement ledger for safe concurrent updates. `purchase_order_status_history` is retained because FR-095 explicitly requires purchase-order history. `prescription_documents` stores metadata for the explicitly required upload feature; file bytes remain outside MySQL.

## 12. Unresolved decisions requiring product-owner/PM approval

The recommendations below are a review baseline, not implicit approval of business policy:

1. **Roles and accounts:** approve stable role codes and permission matrix for the SRS roles; decide whether one account may have multiple roles and who can assign them. Approve whether customer login/portal is enabled at launch. Recommended model permits customer records without accounts and optional one-to-one user links; if enabled, portal users must have the Customer role.
2. **Branch scope:** approve the single-pharmacy baseline. The SRS only calls multi-branch future expansion. If multiple branches are required now, add `pharmacy_branches`, branch FKs, branch-scoped numbering and stock thresholds before implementation.
3. **Medicine visibility and fields:** approve whether `customer_visible` is configurable, what prescription-required items customers can view, and its initial value. `manufacturer`, `description`, and reorder level are included because SRS FR-021 requires them; decide whether blank manufacturer/description values are valid for legacy records.
4. **Costing and prices:** approve currency, rounding, tax/discount rules, whether PO `unit_cost` is expected cost and receipt `actual_unit_cost` is authoritative, and the inventory valuation method (FIFO/average/other). Do not add a single purchase-price column to a batch unless the business guarantees that one lot has one immutable cost.
5. **Sale/payment lifecycle:** define sale statuses, payment success timing, tendered-vs-applied payment amount and change, split tender, credit, voids, invoice numbering, external payment integration, and whether pending payments reserve stock. Baseline assumes a completed sale and stock deduction commit atomically.
6. **Prescription policy:** decide expiration and validation rules, required prescriber fields, document storage/retention, whether a prescription may have multiple items/documents, repeated partial fills, whether one sale can dispense multiple prescriptions, and whether a return restores any prescription allowance. Baseline counts only completed, non-void sale items as dispensed.
7. **Stock and returns:** define batch identifier uniqueness (supplier/manufacturer scope), expiry-day/timezone handling, quarantine/disposal buckets and allowed transitions, return eligibility and refund policy, opening stock, and adjustment approvals. Baseline records each return disposition against the sold allocation and never counts quarantine as saleable.
8. **Purchase workflow:** define PO approval rights/status transitions, over-receipt rules, direct receipts without a PO, supplier delivery/invoice uniqueness, and how receipt costs that differ from PO estimates are approved.
9. **Alerts/audit/privacy:** decide whether alerts must be retained after resolution, notification channels, audit and prescription-document retention, privacy/anonymization requirements, and actor-account deletion policy.
10. **Database operations:** confirm MySQL server version, SQL mode, collation, supported `CHECK` constraints, transaction isolation/deadlock retry policy, backup/recovery targets and migration/release policy. Prisma's MariaDB adapter does not establish server capabilities.

Frontend role-code examples (`admin`, `manager`, `pharmacist`, `cashier`, `inventory_staff`, `customer`) are implementation clues, not approved database role codes.

## 13. Changes from the previous proposal

- Added SRS-required `manufacturer` and `description` to `medicines`; retained medicine-level reorder threshold there.
- Removed `stock_thresholds` from the single-pharmacy baseline to avoid duplicating `medicines.reorder_level`; branch-specific thresholds are a future extension.
- Removed `pharmacy_branches` and all branch IDs from the initial catalogue. Documented multi-branch support as optional future scope under SRS NFR-029.
- Clarified that `goods_receipt_items.actual_unit_cost` is the actual received-cost source; PO item cost is the order estimate. Batch purchase cost is derived using an approved valuation policy, so no single batch purchase-price field is proposed.
- Specified optional one-to-one user associations: customer records do not require accounts, while customer portal access requires an explicitly enabled Customer account/role.
- Added `username` support because SRS FR-001 permits login by email or username; documented hashed password-reset tokens for FR-008.
- Added prescription document metadata and purchase-order status history to cover SRS upload and history requirements.
- Defined safe partial dispensing using completed, non-void linked sale lines and a transaction lock on the prescription item; no mutable remaining-quantity field is stored.
- Made stock buckets explicit for saleable and quarantined quantities. Added exact-one movement-source checks, movement-type/source consistency, unique nullable source indexes, and atomic idempotent posting guidance.
- Rebuilt the Mermaid ERD so its links cover the catalogue FKs and optional/required cardinalities, including users, account links, PO status history, prescription documents and each movement source.
- Rechecked module mapping against all SRS functional requirements and separated SRS requirements from optional design choices.

## 14. Review status

This remains a BE-25/BE-28 design proposal. No Prisma schema, migration, database, or existing record was changed. Resolve the product-owner/PM decisions above before approving an implementation schema.

