# Sales Returns and Refunds ERD

```mermaid
erDiagram
  SALES {
    BIGINT id PK
    VARCHAR sale_number UK
    VARCHAR status
    DATETIME sold_at
  }
  SALES_RETURNS {
    BIGINT id PK
    VARCHAR return_number UK
    BIGINT sale_id FK
    VARCHAR status
    VARCHAR reason
    BIGINT requested_by_user_id FK
    BIGINT processed_by_user_id FK
    DATETIME requested_at
    DATETIME processed_at
  }
  SALES_RETURN_ITEMS {
    BIGINT id PK
    BIGINT sales_return_id FK
    BIGINT sale_item_batch_allocation_id FK
    DECIMAL quantity
    VARCHAR disposition
    DECIMAL refund_amount
  }
  SALE_REFUNDS {
    BIGINT id PK
    BIGINT sales_return_id FK
    BIGINT processed_by_user_id FK
    VARCHAR payment_method
    DECIMAL amount
    VARCHAR status
    VARCHAR reference
  }
  SALE_ITEMS {
    BIGINT id PK
    BIGINT sale_id FK
    BIGINT medicine_id FK
    DECIMAL quantity
  }
  SALE_ITEM_BATCH_ALLOCATIONS {
    BIGINT id PK
    BIGINT sale_item_id FK
    BIGINT batch_id FK
    DECIMAL quantity
  }
  MEDICINE_BATCHES {
    BIGINT id PK
    BIGINT medicine_id FK
    DATE expiry_date
  }
  MEDICINES {
    BIGINT id PK
  }
  USERS {
    BIGINT id PK
  }
  STOCK_MOVEMENTS {
    BIGINT id PK
    BIGINT batch_id FK
    BIGINT actor_user_id FK
    BIGINT sales_return_item_id FK
    VARCHAR stock_bucket
    DECIMAL quantity_delta
  }

  SALES ||--o{ SALES_RETURNS : has
  USERS ||--o{ SALES_RETURNS : requests
  USERS o|--o{ SALES_RETURNS : processes
  SALES_RETURNS ||--o{ SALES_RETURN_ITEMS : contains
  SALE_ITEM_BATCH_ALLOCATIONS ||--o{ SALES_RETURN_ITEMS : returns_from
  SALES_RETURNS ||--o{ SALE_REFUNDS : refunded_by
  USERS ||--o{ SALE_REFUNDS : processes
  SALES ||--o{ SALE_ITEMS : contains
  SALE_ITEMS ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : allocated
  MEDICINE_BATCHES ||--o{ SALE_ITEM_BATCH_ALLOCATIONS : sold_from
  MEDICINES ||--o{ SALE_ITEMS : contains_medicine
  MEDICINE_BATCHES ||--o{ STOCK_MOVEMENTS : records
  USERS ||--o{ STOCK_MOVEMENTS : performs
  SALES_RETURN_ITEMS o|--o| STOCK_MOVEMENTS : posts_return
```

Return quantities are checked against the sale allocation less accepted prior returns. Restocked units increase the saleable bucket only when approved and eligible; quarantined units are recorded in the quarantined bucket. Refund records remain linked to the return and cannot exceed the approved refundable amount.
