# Supplier and Purchase Management ERD

```mermaid
erDiagram
  SUPPLIERS {
    BIGINT id PK
    VARCHAR supplier_code UK
    VARCHAR name
    VARCHAR contact_name
    VARCHAR phone
    VARCHAR email
    VARCHAR address
    VARCHAR status
  }
  PURCHASE_ORDERS {
    BIGINT id PK
    VARCHAR po_number UK
    BIGINT supplier_id FK
    DATE order_date
    DATE expected_date
    VARCHAR status
    BIGINT created_by_user_id FK
    BIGINT approved_by_user_id FK
    DECIMAL subtotal
    DECIMAL tax_amount
    DECIMAL total_amount
  }
  PURCHASE_ORDER_ITEMS {
    BIGINT id PK
    BIGINT purchase_order_id FK
    SMALLINT line_number
    BIGINT medicine_id FK
    DECIMAL ordered_quantity
    DECIMAL unit_cost
    DECIMAL line_total
  }
  PURCHASE_ORDER_STATUS_HISTORY {
    BIGINT id PK
    BIGINT purchase_order_id FK
    BIGINT changed_by_user_id FK
    VARCHAR from_status
    VARCHAR to_status
    DATETIME changed_at
  }
  GOODS_RECEIPTS {
    BIGINT id PK
    VARCHAR receipt_number UK
    BIGINT purchase_order_id FK
    VARCHAR supplier_delivery_number
    BIGINT received_by_user_id FK
    DATETIME received_at
    VARCHAR status
  }
  GOODS_RECEIPT_ITEMS {
    BIGINT id PK
    BIGINT goods_receipt_id FK
    SMALLINT line_number
    BIGINT purchase_order_item_id FK
    BIGINT medicine_batch_id FK
    DECIMAL received_quantity
    DECIMAL actual_unit_cost
  }
  MEDICINES {
    BIGINT id PK
    VARCHAR code UK
    VARCHAR name
  }
  MEDICINE_BATCHES {
    BIGINT id PK
    BIGINT medicine_id FK
    VARCHAR batch_number
    DATE manufactured_on
    DATE expiry_date
  }
  USERS {
    BIGINT id PK
  }
  STOCK_MOVEMENTS {
    BIGINT id PK
    BIGINT goods_receipt_item_id FK
    BIGINT batch_id FK
    BIGINT actor_user_id FK
    BIGINT sale_batch_allocation_id FK
    BIGINT sales_return_item_id FK
    BIGINT stock_adjustment_item_id FK
    DECIMAL quantity_delta
  }
  SALE_ITEM_BATCH_ALLOCATIONS {
    BIGINT id PK
  }
  SALES_RETURN_ITEMS {
    BIGINT id PK
  }
  STOCK_ADJUSTMENT_ITEMS {
    BIGINT id PK
  }

  SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
  USERS ||--o{ PURCHASE_ORDERS : creates
  USERS o|--o{ PURCHASE_ORDERS : approves
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : contains
  MEDICINES ||--o{ PURCHASE_ORDER_ITEMS : orders
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_STATUS_HISTORY : history
  USERS ||--o{ PURCHASE_ORDER_STATUS_HISTORY : records
  PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : has_receipts
  USERS ||--o{ GOODS_RECEIPTS : receives
  GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : contains
  PURCHASE_ORDER_ITEMS ||--o{ GOODS_RECEIPT_ITEMS : fulfilled_by
  MEDICINE_BATCHES ||--o{ GOODS_RECEIPT_ITEMS : assigned_batch
  MEDICINES ||--o{ MEDICINE_BATCHES : has
  MEDICINE_BATCHES ||--o{ STOCK_MOVEMENTS : records
  USERS ||--o{ STOCK_MOVEMENTS : performs
  GOODS_RECEIPT_ITEMS o|--o| STOCK_MOVEMENTS : source_receipt
  SALE_ITEM_BATCH_ALLOCATIONS o|--o| STOCK_MOVEMENTS : source_sale
  SALES_RETURN_ITEMS o|--o| STOCK_MOVEMENTS : source_return
  STOCK_ADJUSTMENT_ITEMS o|--o| STOCK_MOVEMENTS : source_adjustment
```

`PURCHASE_ORDER_ITEMS.unit_cost` is the ordered estimate. `GOODS_RECEIPT_ITEMS.actual_unit_cost` stores the actual received cost. A single batch cost is not stored because a batch/lot can be received at different costs; valuation is derived after the costing method is approved.

The other three stock movement source entities are boundary references. They are included to show every source FK defined by the catalogue; their full attributes are in their owning module diagrams.
