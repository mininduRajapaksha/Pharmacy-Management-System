# User Management ERD

```mermaid
erDiagram
  USERS {
    BIGINT id PK
    VARCHAR username UK
    VARCHAR email UK
    VARCHAR password_hash
    BIGINT employee_id FK
    BIGINT customer_id FK
    BOOLEAN is_active
    DATETIME last_login_at
    DATETIME(3) passwordChangedAt
  }
  ROLES {
    BIGINT id PK
    VARCHAR code UK
    VARCHAR name
    BOOLEAN is_active
  }
  USER_ROLES {
    BIGINT user_id PK, FK
    BIGINT role_id PK, FK
    BIGINT assigned_by_user_id FK
    DATETIME assigned_at
  }
  USER_SESSIONS {
    BIGINT id PK
    BIGINT user_id FK
    CHAR refresh_token_hash UK
    DATETIME expires_at
    DATETIME revoked_at
  }
  PASSWORD_RESET_TOKENS {
    BIGINT id PK
    BIGINT user_id FK
    CHAR token_hash UK
    DATETIME expires_at
    DATETIME used_at
  }
  EMPLOYEES {
    BIGINT id PK
    VARCHAR employee_number UK
    VARCHAR first_name
    VARCHAR last_name
    VARCHAR job_title
    VARCHAR status
  }
  CUSTOMERS {
    BIGINT id PK
    VARCHAR customer_number UK
    VARCHAR name
    VARCHAR phone
    VARCHAR email
    VARCHAR status
  }
  SYSTEM_SETTINGS {
    BIGINT id PK
    VARCHAR setting_key UK
    JSON setting_value
    BIGINT updated_by_user_id FK
  }
  AUDIT_LOGS {
    BIGINT id PK
    BIGINT actor_user_id FK
    VARCHAR entity_type
    VARCHAR entity_id
    VARCHAR action
    DATETIME occurred_at
  }

  USERS ||--o{ USER_ROLES : has
  ROLES ||--o{ USER_ROLES : assigned_as
  USERS o|--o{ USER_ROLES : assigns
  USERS ||--o{ USER_SESSIONS : owns
  USERS ||--o{ PASSWORD_RESET_TOKENS : requests
  EMPLOYEES o|--o| USERS : optional_account
  CUSTOMERS o|--o| USERS : optional_account
  USERS o|--o{ SYSTEM_SETTINGS : updates
  USERS o|--o{ AUDIT_LOGS : performs
```

`users.employee_id` and `users.customer_id` are nullable unique FKs. The design also requires a user to link to no more than one of employee/customer. A customer record does not require a login; an enabled customer portal account must have the Customer role. `user_sessions` is optional if persistent/revocable sessions are selected.
