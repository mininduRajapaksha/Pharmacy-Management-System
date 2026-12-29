# BE-22–BE-24 Purchase Orders, Receiving, and Inventory Alerts

All endpoints require a valid bearer access token. IDs are decimal strings in JSON responses.

## BE-22 Purchase orders

Base path: `/api/v1/purchase-orders`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Paginated list; optional `supplierId` and `status` filters. |
| `POST` | `/` | Create a draft order with one or more medicine lines. Totals are calculated by the API. |
| `GET` | `/:id` | Retrieve order, lines, and append-only status history. |
| `PUT` | `/:id` | Replace order details and lines while the order is `DRAFT`. |
| `POST` | `/:id/submit` | Transition `DRAFT` to `PENDING`. |
| `POST` | `/:id/approve` | Transition `PENDING` to `APPROVED`. |
| `POST` | `/:id/cancel` | Cancel an order before any receipt has been posted. |

Create request:

```json
{
  "supplierId": "5",
  "orderDate": "2026-01-10",
  "expectedDate": "2026-01-17",
  "currency": "LKR",
  "notes": "Routine replenishment",
  "items": [
    {
      "medicineId": "12",
      "orderedQuantity": "100",
      "unitCost": "2.50",
      "taxRate": "0"
    }
  ]
}
```

Line totals, subtotal, tax, and total are computed using integer-scaled arithmetic and returned with the order. The lifecycle is `DRAFT → PENDING → APPROVED → RECEIVED`; `RECEIVED` is set automatically when every ordered quantity has been posted. `CANCELLED` is allowed before posted receiving.

## BE-23 Stock receiving

Base path: `/api/v1/goods-receipts`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Paginated receipt history; optional `purchaseOrderId` and `status` filters. |
| `POST` | `/` | Create a stock-neutral draft receipt against an approved purchase order. |
| `GET` | `/:id` | Retrieve receipt, PO lines, medicine batches, and receiver. |
| `POST` | `/:id/confirm` | Validate cumulative received quantities and post stock movements atomically. |
| `POST` | `/:id/cancel` | Cancel a draft receipt. |

Create request:

```json
{
  "purchaseOrderId": "8",
  "supplierDeliveryNumber": "DEL-008",
  "notes": "First partial delivery",
  "items": [
    {
      "purchaseOrderItemId": "22",
      "batchNumber": "BATCH-2026-01",
      "manufacturedOn": "2025-12-01",
      "expiryDate": "2027-12-01",
      "receivedQuantity": "40",
      "damagedQuantity": "2",
      "actualUnitCost": "2.50"
    }
  ],
"receivedAt": "2026-01-17"
}
```

`actualUnitCost` is optional and defaults to the purchase-order line cost. Existing batch numbers must match the same medicine, manufacturing date, and expiry date; removed batches cannot be received. Confirming a receipt locks its purchase order, rejects quantities above the remaining ordered quantity, and commits the receipt, stock ledger movements, batch balances, and PO completion status in one transaction. Expired or otherwise unsaleable batches are routed to quarantined stock by the shared stock service.
`damagedQuantity` is optional and defaults to `0`; damaged units count toward the received purchase-order quantity but are excluded from saleable and quarantined stock balances.
`receivedAt` is an optional `YYYY-MM-DD` date used for receiving history; it defaults to the confirmation date.

## BE-24 Inventory alerts

Base path: `/api/v1/alerts`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Paginated alert list; optional `alertType`, `status`, and `medicineId` filters. |
| `GET` | `/:id` | Retrieve an alert and its medicine/batch context. |
| `POST` | `/scan?expiryWithinDays=30` | Generate or refresh low-stock and approaching-expiry alerts and resolve stale alerts. Threshold accepts 0–365 days. |
| `PUT` | `/medicines/:medicineId/minimum-stock` | Set a medicine's minimum stock level using `{ "minimumStockLevel": "25" }`. |
| `POST` | `/:id/acknowledge` | Acknowledge an open alert and record the authenticated user. |
| `POST` | `/:id/resolve` | Resolve an open or acknowledged alert. |

Low-stock checks compare the medicine's `reorderLevel` with saleable quantity from active, non-expired batches. Expiry alerts are batch-specific and generated only for active batches with positive saleable stock inside the requested date window. Scans are safe to repeat: active alerts are deduplicated, resolved conditions are reopened if they recur, and stale open/acknowledged alerts are resolved.
