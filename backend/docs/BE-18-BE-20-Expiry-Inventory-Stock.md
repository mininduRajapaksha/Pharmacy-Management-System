# BE-18 to BE-20: Expiry, Inventory, and Stock APIs

All endpoints require an active user's access token:

```http
Authorization: Bearer <accessToken>
```

The Prisma generator emits TypeScript client files; backend npm scripts use
Node's `--experimental-strip-types` option and require Node.js 22.6 or newer.

## BE-18: Expiry

### Approaching expiry

`GET /api/v1/expiry/approaching?days=60&page=1&limit=20`

Returns active batches with physical stock whose expiry date is from today
through the requested threshold, inclusive. `days` is optional and defaults to
`EXPIRY_ALERT_DAYS` (90 if unset); values from 1 through 3650 are accepted.
Records are read from the existing batch and stock tables.

### Expired and removed records

- `GET /api/v1/expiry/expired?page=1&limit=20` lists batches past their expiry
  date, plus batches already marked `EXPIRED`.
- `GET /api/v1/expiry/removed?page=1&limit=20` lists retained records marked
  `REMOVED`.
- `POST /api/v1/expiry/:id/remove` removes an expired batch from active stock
  without deleting its history.

Removal body:

```json
{ "reason": "Expired stock disposed according to pharmacy policy" }
```

Removal is transactional: both stock buckets are set to zero, an approved
adjustment is written with the reason, each non-zero balance change gets a
movement record, and the batch is marked `REMOVED`. Only an expired batch can
be removed through this endpoint.
Sale operations also reject batches that are not `ACTIVE` or whose expiry date
is before today, even if their stored status has not yet been refreshed.

## BE-19: Inventory

- `GET /api/v1/inventory` returns paginated medicine-level totals.
- `GET /api/v1/inventory/medicines/:id` returns one medicine's totals.
- `GET /api/v1/inventory/batches` returns paginated batch-level balances.
- `GET /api/v1/inventory/batches/:id` returns one batch's balances.

List endpoints accept `search`, `medicineId`, `page`, and `limit`. Medicine
inventory accepts `availability=in_stock|out_of_stock|low_stock`; batch
inventory accepts `availability=in_stock|out_of_stock`. Page size defaults to
20 and is capped at 100. `quantityAvailable` counts only saleable stock from
active, unexpired batches. Quarantined and expired stock remains included in
physical `quantityOnHand` until removed.

## BE-20: Stock service and adjustments

### Manual adjustments

`POST /api/v1/stock/adjustments`

```json
{
  "reason": "Physical count correction",
  "items": [
    {
      "batchId": "8",
      "stockBucket": "SALEABLE",
      "countedQuantity": "1987.500"
    }
  ]
}
```

`countedQuantity` is the absolute counted balance for that bucket, not a delta.
Adjustments are immediately approved by the requesting user. Each changed
balance is updated atomically and produces an adjustment item and immutable
stock movement. Expired or inactive batches cannot receive more saleable stock.

- `GET /api/v1/stock/adjustments/:id` returns the adjustment, items, and linked
  movements.
- `GET /api/v1/stock/movements?batchId=8&medicineId=12&movementType=ADJUSTMENT&page=1&limit=20`
  returns paginated movement history.

### Reusable transactional operations

`src/services/stockService.js` exports `recordSale`, `recordReceipt`, and
`recordReturn`. Call them with the existing Prisma transaction and the persisted
source-row ID (`SaleItemBatchAllocation`, `GoodsReceiptItem`, or
`SalesReturnItem`) so the source record, balance update, and movement commit or
roll back together. The service verifies that source batch and quantity match,
prevents negative stock and concurrent lost updates, and routes expired
receipts/returns to quarantine. Return dispositions are `RESTOCK`, `QUARANTINE`,
or `DISCARD`. Return processing must call `recordReturn` only after the return
workflow approves the persisted return item and verifies its remaining
returnable quantity. `DISCARD` returns do not increase stock or create a stock
movement.

No schema or migration changes are required; these APIs use the existing
`MedicineBatch`, `BatchStock`, `StockMovement`, `StockAdjustment`, and
`StockAdjustmentItem` models.
