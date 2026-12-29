# Sales and Payment Management ERD

```mermaid
erDiagram
  SALES {
    BIGINT id PK
    VARCHAR sale_number UK
    VARCHAR invoice_number UK
    BIGINT customer_id FK
    BIGINT cashier_user_id FK
    VARCHAR status
    DATETIME sold_at
    DECIMAL subtotal
    DECIMAL discount_amount
    DECIMAL tax_amount
    DECIMAL total_amount
    VARCHAR idempotency_key UK
  }
  SALE_ITEMS {
    BIGINT id PK
    BIGINT sale_id FK
    SMALLINT line_number
    BIGINT medicine_id FK
    BIGINT prescription_item_id FK
    VARCHAR medicine_code_snapshot
    VARCHAR medicine_name_snapshot
    DECIMAL quantity
    DECIMAL unit_price
    DECIMAL line_total
  }
  SALE_ITEM_BATCH_ALLOCATIONS {
    BIGINT id PK
    BIGINT sale_item_id FK
    BIGINT batch_id FK
    DECIMAL quantity
  }
  SALE_PAYMENTS {
    BIGINT id PK
    BIGINT sale_id FK
    BIGINT recorded_by_user_id FK
    VARCHAR payment_method
    DECIMAL amount
    DECIMAL(13,2) tenderedAmount
    DECIMAL(13,2) changeAmount
    VARCHAR status
    VARCHAR reference
  }
  CUSTOMERS {
    BIGINT id PK
    VARCHAR customer_number UK
    VARCHAR name
  }
  USERS {
    BIGINT id PK
  }
  MEDICINES {
    BIGINT id PK
    VARCHAR code UK
    VARCHAR name
  }
  PRESCRIPTION_ITEMS {
    BIGINT id PK
    BIGINT prescription_id FK
    BIGINT medicine_id FK
    DECIMAL prescribed_quantity
  }
  PRESCRIPTIONS {
    BIGINT id PK
  }
  MEDICINE_BATCHES {
    BIGINT id PK
    BIGINT medicine_id FK
    DATE expiry_date
  }
  STOCK_MOVEMENTS {
    BIGINT id PK
    BIGINT batch_id FK
    BIGINT actor_user_id FK
    BIGINT sale_batch_allocation_id FK
    DECIMAL quantity_delta
  }

  CUSTOMERS o|--o{ SALES : customer_for
  USERS ||--o{ SALES : cashier
  SALES ||--o{ SALE_ITEMS : contains
  MEDICINES ||--o{ SALE_ITEMS : sold
  PRESCRIPTION_ITEMS o|--o{ SALE_ITEMS : dispensed_against
  SALE_ITEMS ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : allocated
  MEDICINE_BATCHES ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : sourced_from
  SALES ||--o{ SALE_PAYMENTS : paid_by
  USERS ||--o{ SALE_PAYMENTS : records
  MEDICINES ||--o{ PRESCRIPTION_ITEMS : prescribed
  PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : includes
  MEDICINES ||--o{ MEDICINE_BATCHES : has
  SALE_ITEM_BATCH_ALLOCATIONS o|--o| STOCK_MOVEMENTS : posts_deduction
  USERS ||--o{ STOCK_MOVEMENTS : performs
```

Walk-in sales use a null `customer_id`. A completed sale requires lines and batch allocations matching each line quantity. Sale header, payments, allocations, stock balances, and movement records are committed atomically.
