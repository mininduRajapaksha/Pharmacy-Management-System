# Combined MediPharm ERD Overview

```mermaid
erDiagram
  USERS {
    BIGINT id PK
    VARCHAR username UK
    VARCHAR email UK
    BIGINT employee_id FK
    BIGINT customer_id FK
    DATETIME(3) passwordChangedAt
  }
  ROLES {
    BIGINT id PK
    VARCHAR code UK
  }
  USER_ROLES {
    BIGINT user_id PK, FK
    BIGINT role_id PK, FK
    BIGINT assigned_by_user_id FK
  }
  EMPLOYEES {
    BIGINT id PK
    VARCHAR employee_number UK
  }
  CUSTOMERS {
    BIGINT id PK
    VARCHAR customer_number UK
  }
  MEDICINE_CATEGORIES {
    BIGINT id PK
    VARCHAR name UK
  }
  MEDICINES {
    BIGINT id PK
    VARCHAR code UK
    BIGINT category_id FK
    VARCHAR manufacturer
    TEXT description
    DECIMAL reorder_level
  }
  MEDICINE_BATCHES {
    BIGINT id PK
    BIGINT medicine_id FK
    BIGINT created_by_user_id FK
    VARCHAR batch_number
    DATE expiry_date
    DECIMAL(13,2) purchasePrice
  }
  BATCH_STOCK {
    BIGINT batch_id PK, FK
    DECIMAL quantity_saleable
    DECIMAL quantity_quarantined
  }
  STOCK_MOVEMENTS {
    BIGINT id PK
    BIGINT batch_id FK
    BIGINT actor_user_id FK
    BIGINT goods_receipt_item_id FK
    BIGINT sale_batch_allocation_id FK
    BIGINT sales_return_item_id FK
    BIGINT stock_adjustment_item_id FK
  }
  INVENTORY_ALERTS {
    BIGINT id PK
    BIGINT medicine_id FK
    BIGINT batch_id FK
    BIGINT acknowledged_by_user_id FK
  }
  STOCK_ADJUSTMENTS {
    BIGINT id PK
    BIGINT created_by_user_id FK
    BIGINT approved_by_user_id FK
  }
  STOCK_ADJUSTMENT_ITEMS {
    BIGINT id PK
    BIGINT stock_adjustment_id FK
    BIGINT batch_id FK
  }
  SUPPLIERS {
    BIGINT id PK
    VARCHAR supplier_code UK
  }
  PURCHASE_ORDERS {
    BIGINT id PK
    BIGINT supplier_id FK
    BIGINT created_by_user_id FK
    BIGINT approved_by_user_id FK
    VARCHAR po_number UK
  }
  PURCHASE_ORDER_ITEMS {
    BIGINT id PK
    BIGINT purchase_order_id FK
    BIGINT medicine_id FK
  }
  PURCHASE_ORDER_STATUS_HISTORY {
    BIGINT id PK
    BIGINT purchase_order_id FK
    BIGINT changed_by_user_id FK
  }
  GOODS_RECEIPTS {
    BIGINT id PK
    BIGINT purchase_order_id FK
    BIGINT received_by_user_id FK
    VARCHAR receipt_number UK
  }
  GOODS_RECEIPT_ITEMS {
    BIGINT id PK
    BIGINT goods_receipt_id FK
    BIGINT purchase_order_item_id FK
    BIGINT medicine_batch_id FK
    DECIMAL actual_unit_cost
  }
  PRESCRIPTIONS {
    BIGINT id PK
    BIGINT customer_id FK
    BIGINT created_by_user_id FK
    BIGINT reviewed_by_user_id FK
    VARCHAR reference_number UK
  }
  PRESCRIPTION_DOCUMENTS {
    BIGINT id PK
    BIGINT prescription_id FK
    BIGINT uploaded_by_user_id FK
  }
  PRESCRIPTION_ITEMS {
    BIGINT id PK
    BIGINT prescription_id FK
    BIGINT medicine_id FK
  }
  SALES {
    BIGINT id PK
    BIGINT customer_id FK
    BIGINT cashier_user_id FK
    VARCHAR sale_number UK
    VARCHAR invoice_number UK
  }
  SALE_ITEMS {
    BIGINT id PK
    BIGINT sale_id FK
    BIGINT medicine_id FK
    BIGINT prescription_item_id FK
  }
  SALE_ITEM_BATCH_ALLOCATIONS {
    BIGINT id PK
    BIGINT sale_item_id FK
    BIGINT batch_id FK
  }
  SALE_PAYMENTS {
    BIGINT id PK
    BIGINT sale_id FK
    BIGINT recorded_by_user_id FK
    DECIMAL(13,2) tenderedAmount
    DECIMAL(13,2) changeAmount
  }
  SALES_RETURNS {
    BIGINT id PK
    BIGINT sale_id FK
    BIGINT requested_by_user_id FK
    BIGINT processed_by_user_id FK
  }
  SALES_RETURN_ITEMS {
    BIGINT id PK
    BIGINT sales_return_id FK
    BIGINT sale_item_batch_allocation_id FK
  }
  SALE_REFUNDS {
    BIGINT id PK
    BIGINT sales_return_id FK
    BIGINT processed_by_user_id FK
  }

  USERS ||--o{ USER_ROLES : assigned
  ROLES ||--o{ USER_ROLES : grants
  USERS o|--o{ USER_ROLES : assigns
  EMPLOYEES o|--o| USERS : account_for
  CUSTOMERS o|--o| USERS : account_for
  MEDICINE_CATEGORIES ||--o{ MEDICINES : classifies
  MEDICINES ||--o{ MEDICINE_BATCHES : has
  USERS ||--o{ MEDICINE_BATCHES : records
  MEDICINE_BATCHES ||--|| BATCH_STOCK : balance
  MEDICINE_BATCHES ||--o{ STOCK_MOVEMENTS : records
  MEDICINES ||--o{ INVENTORY_ALERTS : triggers
  MEDICINE_BATCHES o|--o{ INVENTORY_ALERTS : expiry_alert
  USERS o|--o{ INVENTORY_ALERTS : acknowledges
  USERS ||--o{ STOCK_MOVEMENTS : performs
  STOCK_ADJUSTMENTS ||--o{ STOCK_ADJUSTMENT_ITEMS : contains
  USERS ||--o{ STOCK_ADJUSTMENTS : creates
  USERS o|--o{ STOCK_ADJUSTMENTS : approves
  MEDICINE_BATCHES ||--o{ STOCK_ADJUSTMENT_ITEMS : adjusts
  SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
  USERS ||--o{ PURCHASE_ORDERS : creates
  USERS o|--o{ PURCHASE_ORDERS : approves
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : contains
  MEDICINES ||--o{ PURCHASE_ORDER_ITEMS : orders
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_STATUS_HISTORY : history
  USERS ||--o{ PURCHASE_ORDER_STATUS_HISTORY : records
  PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : has_receipts
  USERS ||--o{ GOODS_RECEIPTS : receives_by
  GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : contains
  PURCHASE_ORDER_ITEMS ||--o{ GOODS_RECEIPT_ITEMS : fulfills
  MEDICINE_BATCHES ||--o{ GOODS_RECEIPT_ITEMS : assigned_to
  CUSTOMERS ||--o{ PRESCRIPTIONS : owns
  USERS ||--o{ PRESCRIPTIONS : creates
  USERS o|--o{ PRESCRIPTIONS : reviews
  PRESCRIPTIONS ||--o{ PRESCRIPTION_DOCUMENTS : files
  USERS ||--o{ PRESCRIPTION_DOCUMENTS : uploads
  PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : lines
  MEDICINES ||--o{ PRESCRIPTION_ITEMS : specifies
  CUSTOMERS o|--o{ SALES : customer_for
  USERS ||--o{ SALES : cashier
  SALES ||--o{ SALE_ITEMS : contains
  MEDICINES ||--o{ SALE_ITEMS : sells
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
  GOODS_RECEIPT_ITEMS o|--o| STOCK_MOVEMENTS : source_receipt
  SALE_ITEM_BATCH_ALLOCATIONS o|--o| STOCK_MOVEMENTS : source_sale
  SALES_RETURN_ITEMS o|--o| STOCK_MOVEMENTS : source_return
  STOCK_ADJUSTMENT_ITEMS o|--o| STOCK_MOVEMENTS : source_adjustment
```

The single-pharmacy overview omits optional session/reset/audit/settings details for readability; those are shown in the User Management diagram. It also omits `system_settings` and `audit_logs`, which do not join the operational stock/sales flow. The full relationships and attributes are available in module diagrams.
