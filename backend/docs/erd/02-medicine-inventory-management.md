# Medicine and Inventory Management ERD

```mermaid
erDiagram
  MEDICINE_CATEGORIES {
    BIGINT id PK
    VARCHAR name UK
    VARCHAR description
    BOOLEAN is_active
  }
  MEDICINES {
    BIGINT id PK
    VARCHAR code UK
    VARCHAR name
    BIGINT category_id FK
    TEXT description
    VARCHAR manufacturer
    DECIMAL selling_price
    DECIMAL reorder_level
    BOOLEAN prescription_required
    BOOLEAN customer_visible
    BOOLEAN is_active
  }
  MEDICINE_BATCHES {
    BIGINT id PK
    BIGINT medicine_id FK
    VARCHAR batch_number
    DATE manufactured_on
    DATE expiry_date
    DECIMAL(13,2) purchasePrice
    VARCHAR status
    BIGINT created_by_user_id FK
  }
  BATCH_STOCK {
    BIGINT batch_id PK, FK
    DECIMAL quantity_saleable
    DECIMAL quantity_quarantined
    INT version
    DATETIME updated_at
  }
  STOCK_MOVEMENTS {
    BIGINT id PK
    BIGINT batch_id FK
    VARCHAR movement_type
    VARCHAR stock_bucket
    DECIMAL quantity_delta
    DECIMAL quantity_before
    DECIMAL quantity_after
    BIGINT actor_user_id FK
    BIGINT goods_receipt_item_id FK
    BIGINT sale_batch_allocation_id FK
    BIGINT sales_return_item_id FK
    BIGINT stock_adjustment_item_id FK
    DATETIME occurred_at
  }
  INVENTORY_ALERTS {
    BIGINT id PK
    BIGINT medicine_id FK
    BIGINT batch_id FK
    VARCHAR alert_type
    VARCHAR dedupe_key UK
    VARCHAR status
    BIGINT acknowledged_by_user_id FK
    DATETIME detected_at
  }
  STOCK_ADJUSTMENTS {
    BIGINT id PK
    VARCHAR adjustment_number UK
    VARCHAR reason
    VARCHAR status
    BIGINT created_by_user_id FK
    BIGINT approved_by_user_id FK
  }
  STOCK_ADJUSTMENT_ITEMS {
    BIGINT id PK
    BIGINT stock_adjustment_id FK
    BIGINT batch_id FK
    VARCHAR stock_bucket
    DECIMAL system_quantity
    DECIMAL counted_quantity
    DECIMAL quantity_delta
  }
  USERS {
    BIGINT id PK
  }
  GOODS_RECEIPT_ITEMS {
    BIGINT id PK
    BIGINT medicine_batch_id FK
  }
  SALE_ITEM_BATCH_ALLOCATIONS {
    BIGINT id PK
    BIGINT batch_id FK
  }
  SALES_RETURN_ITEMS {
    BIGINT id PK
    BIGINT sale_item_batch_allocation_id FK
  }

  MEDICINE_CATEGORIES ||--o{ MEDICINES : classifies
  MEDICINES ||--o{ MEDICINE_BATCHES : has
  USERS ||--o{ MEDICINE_BATCHES : records
  MEDICINE_BATCHES ||--|| BATCH_STOCK : has_balance
  MEDICINE_BATCHES ||--o{ STOCK_MOVEMENTS : records
  USERS ||--o{ STOCK_MOVEMENTS : performs
  MEDICINES ||--o{ INVENTORY_ALERTS : triggers
  MEDICINE_BATCHES o|--o{ INVENTORY_ALERTS : may_trigger_expiry
  USERS o|--o{ INVENTORY_ALERTS : acknowledges
  STOCK_ADJUSTMENTS ||--o{ STOCK_ADJUSTMENT_ITEMS : contains
  USERS ||--o{ STOCK_ADJUSTMENTS : creates
  USERS o|--o{ STOCK_ADJUSTMENTS : approves
  MEDICINE_BATCHES ||--o{ STOCK_ADJUSTMENT_ITEMS : adjusts
  MEDICINE_BATCHES ||--o{ GOODS_RECEIPT_ITEMS : received_as
  MEDICINE_BATCHES ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : allocated_from
  SALE_ITEM_BATCH_ALLOCATIONS ||--o{ SALES_RETURN_ITEMS : returned_from
  GOODS_RECEIPT_ITEMS o|--o| STOCK_MOVEMENTS : source_receipt
  SALE_ITEM_BATCH_ALLOCATIONS o|--o| STOCK_MOVEMENTS : source_sale
  SALES_RETURN_ITEMS o|--o| STOCK_MOVEMENTS : source_return
  STOCK_ADJUSTMENT_ITEMS o|--o| STOCK_MOVEMENTS : source_adjustment
```

The three receipt/sale/return source entities are repeated as boundary references so the stock movement FKs are visible; their full definitions are in the corresponding module diagrams. Exactly one of the four source FKs on `STOCK_MOVEMENTS` is populated. Each source FK is unique, so one source line cannot post duplicate movements. `BATCH_STOCK` is the locked operational balance; every change is committed with its movement in one transaction.
