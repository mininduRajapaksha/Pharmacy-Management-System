# BE-21 Supplier APIs

All endpoints require a valid bearer access token.

Base path: `/api/v1/suppliers`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | List suppliers. Supports `search`, `status`, `page`, and `limit`. |
| `POST` | `/` | Register an active supplier. |
| `GET` | `/:id` | Retrieve supplier details. |
| `PUT` | `/:id` | Update supplied supplier fields. |
| `PATCH` | `/:id/status` | Activate or deactivate a supplier with `{ "status": "ACTIVE" }` or `{ "status": "INACTIVE" }`. |
| `GET` | `/:id/purchase-history` | Paginated purchase orders and their goods-receipt history. |

Example supplier:

```json
{
  "supplierCode": "SUP-001",
  "name": "Example Medical Supply",
  "contactName": "Sales Desk",
  "phone": "+94110000000",
  "email": "sales@example.test",
  "address": "Colombo",
  "registrationNumber": "REG-001"
}
```

Supplier codes are unique. Inactive suppliers remain visible in history but cannot be used to create, submit, or approve new purchase orders.