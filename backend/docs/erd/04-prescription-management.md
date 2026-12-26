# Prescription Management ERD

```mermaid
erDiagram
  CUSTOMERS {
    BIGINT id PK
    VARCHAR customer_number UK
    VARCHAR name
    VARCHAR phone
    VARCHAR email
  }
  PRESCRIPTIONS {
    BIGINT id PK
    BIGINT customer_id FK
    VARCHAR reference_number UK
    DATE prescribed_on
    DATE expires_on
    VARCHAR prescriber_name
    VARCHAR prescriber_registration
    VARCHAR status
    BIGINT created_by_user_id FK
    BIGINT reviewed_by_user_id FK
  }
  PRESCRIPTION_DOCUMENTS {
    BIGINT id PK
    BIGINT prescription_id FK
    VARCHAR storage_key
    VARCHAR original_filename
    VARCHAR content_type
    BIGINT uploaded_by_user_id FK
    DATETIME uploaded_at
  }
  PRESCRIPTION_ITEMS {
    BIGINT id PK
    BIGINT prescription_id FK
    SMALLINT line_number
    BIGINT medicine_id FK
    DECIMAL prescribed_quantity
    VARCHAR dosage_instructions
    SMALLINT duration_days
  }
  MEDICINES {
    BIGINT id PK
    VARCHAR code UK
    VARCHAR name
  }
  USERS {
    BIGINT id PK
  }
  SALES {
    BIGINT id PK
    VARCHAR sale_number UK
    VARCHAR status
  }
  SALE_ITEMS {
    BIGINT id PK
    BIGINT sale_id FK
    BIGINT prescription_item_id FK
    BIGINT medicine_id FK
    DECIMAL quantity
  }

  CUSTOMERS ||--o{ PRESCRIPTIONS : owns
  USERS ||--o{ PRESCRIPTIONS : creates
  USERS o|--o{ PRESCRIPTIONS : reviews
  PRESCRIPTIONS ||--o{ PRESCRIPTION_DOCUMENTS : has_documents
  USERS ||--o{ PRESCRIPTION_DOCUMENTS : uploads
  PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : has_lines
  MEDICINES ||--o{ PRESCRIPTION_ITEMS : prescribes
  PRESCRIPTION_ITEMS o|--o{ SALE_ITEMS : dispensed_by
  SALES ||--o{ SALE_ITEMS : contains
  MEDICINES ||--o{ SALE_ITEMS : sells
```

`SALES` and `SALE_ITEMS` are repeated boundary entities from the Sales module so the dispensing relationship is explicit. Remaining allowance is derived from the prescribed quantity minus quantities on completed, non-void linked sale items. The sale transaction locks the prescription item before checking and writing a partial fill.
