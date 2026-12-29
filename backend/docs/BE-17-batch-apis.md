# BE-17 Batch APIs

Base path: `/api/v1/batches`

All endpoints require an active user and an access token:

```http
Authorization: Bearer <accessToken>
```

Batch IDs and medicine IDs are positive integer strings. Dates use `YYYY-MM-DD`.
Quantities support up to three decimal places; purchase prices support up to two.

## Register a batch

`POST /api/v1/batches`

```json
{
  "medicineId": "12",
  "batchNumber": "BCH-2026-046",
  "manufacturedOn": "2026-01-05",
  "expiryDate": "2028-01-05",
  "purchasePrice": "4.50",
  "quantity": "2000"
}
```

Batch registration and its opening stock are recorded in one transaction. A
positive opening quantity creates an approved stock adjustment and stock
movement attributed to the registering user. If the batch is already expired,
the opening quantity is placed in quarantine instead of saleable stock.

## List and search batches

`GET /api/v1/batches?page=1&limit=20&search=046&medicineId=12`

All query parameters are optional. `page` defaults to `1`, `limit` defaults to
`20` and is capped at `100`; `search` matches the batch number, medicine name,
or medicine code. `medicineId` filters by medicine.

## View a batch

`GET /api/v1/batches/:id`

## Update a batch

`PUT /api/v1/batches/:id`

Send one or more editable fields: `batchNumber`, `manufacturedOn`, `expiryDate`,
`purchasePrice`, or `quantity`. `medicineId` cannot be changed. If the expiry
date of an active batch is moved into the past, the batch is marked expired and
its saleable quantity moves to quarantine in the same transaction. Quantity
changes are audited as stock adjustments and movements. Concurrent stock
changes are rejected with `409 Conflict`.

## Response format

Successful responses have the following shape:

```json
{
  "success": true,
  "message": "Batch retrieved successfully",
  "data": {
    "id": "8",
    "medicineId": "12",
    "batchNumber": "BCH-2026-046",
    "manufacturedOn": "2026-01-05",
    "expiryDate": "2028-01-05",
    "purchasePrice": "4.50",
    "quantity": "2000",
    "quantitySaleable": "2000.000",
    "quantityQuarantined": "0.000",
    "status": "ACTIVE",
    "medicine": {
      "id": "12",
      "code": "MED-012",
      "name": "Example medicine",
      "baseUnit": "tablet"
    },
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-02T00:00:00.000Z"
  }
}
```

List responses wrap `items` and `pagination` in `data`. Validation errors return
`400`, missing batches or medicines return `404`, duplicate batch numbers and
stock conflicts return `409`, and missing or invalid authentication returns
`401`.

No schema or migration changes are required for this module; it uses the
existing batch, stock, adjustment, and movement tables.
