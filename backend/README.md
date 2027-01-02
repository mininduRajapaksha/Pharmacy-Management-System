# Pharmacy Management System API

Express API for the pharmacy system. Customer endpoints use the shared Prisma
schema and MySQL connection configuration.

## Run locally

1. Install Node.js 20.19 or newer.
2. From this directory, run `npm ci`.
3. Copy `.env.example` to `.env` and set `DB_HOST`, `DB_PORT`, `DB_USER`,
   `DB_PASSWORD`, and `DB_NAME` for your local MySQL database.
4. Run `npm run db:generate` to generate the Prisma client.
5. Run `npm run dev` to start the API on port 5000.

The shared database schema and migrations are coordinated by the database
owner. Generating the Prisma client does not create tables; run the reviewed
shared migration before using the customer endpoints against MySQL.

## Customer APIs (BE-09 and BE-10)

All routes are under `/api/v1/customers`.

| Method | Path | Description |
|---|---|---|
| `POST` | `/` | Register a customer |
| `GET` | `/` | List and search customers by name or contact number |
| `GET` | `/:customerId` | View a customer profile |
| `PATCH` | `/:customerId` | Update supplied contact/profile fields |
| `PATCH` | `/:customerId/status` | Activate or deactivate a customer |
| `GET` | `/:customerId/purchase-history` | Paginated completed sales, sale items, and payment records |

List filters: `search`, `status` (`ACTIVE` or `INACTIVE`), `page` (default 1),
and `limit` (default 20, maximum 100). Purchase-history supports `page` and
`limit`. A search term matches customer name or phone number.

Customer writes use `name` and `contactNumber`; email, address, and notes are
optional. The API maps `contactNumber` to the shared schema's `phone` field.
Deactivation is a soft status change, so sales and purchase history remain
linked. Purchase history only includes sales with status `COMPLETED`. Monetary
and quantity fields in purchase history are returned as decimal strings to
preserve database precision, and database IDs are serialized as strings.

Responses use `{ "success": true, "data": ... }`. Validation errors return
HTTP 400, missing customers return 404, and unique-key conflicts return 409.

## Tests

Run `npm test`. Customer API tests use an injected Prisma mock, so they do not
need a running MySQL server.

Authentication middleware is part of the separate BE-02/BE-03 work and must be
integrated before exposing customer personal data outside a trusted development
environment.

## Prescriptions and sales (BE-11 and BE-12)

All endpoints below expect the authentication middleware to set `req.user.id`.
The creator, reviewer, uploader, and cashier IDs are taken from that verified
user context, never from request fields.

### Prescriptions

All routes are under `/api/v1/prescriptions`.

| Method | Path | Description |
|---|---|---|
| `POST` | `/` | Create a pending prescription with medicine items |
| `GET` | `/` | Search by reference, customer name, or contact number |
| `GET` | `/:prescriptionId` | View prescription, customer, items, and document metadata |
| `PATCH` | `/:prescriptionId` | Update a pending prescription and optionally replace its items |
| `PATCH` | `/:prescriptionId/review` | Verify or reject a pending prescription and record the pharmacist |
| `POST` | `/:prescriptionId/documents` | Upload a PDF, JPEG, or PNG using multipart field `document` |

Prescription creation takes `customerId`, `referenceNumber`, `prescribedOn`,
`prescriberName`, optional `expiresOn` and registration number, and one or more
items (`medicineId`, `prescribedQuantity`, `dosageInstructions`, optional
duration and notes). References are normalized to uppercase and unique. Only
active customers and medicines may be used. A created prescription starts as
`PENDING`; review changes it to `VERIFIED` or `REJECTED` and records the
authenticated pharmacist and timestamp. Updates and document uploads are
restricted to pending prescriptions.

Document uploads are limited to 10 MB and checked against PDF/JPEG/PNG file
signatures. The default local development storage is `backend/storage`, which
is git-ignored and not exposed as a public static directory. Only opaque storage
keys and file metadata are stored in MySQL. Replace this adapter with the
approved private object-storage service before production use.

### Sales

All routes are under `/api/v1/sales`.

| Method | Path | Description |
|---|---|---|
| `POST` | `/` | Create a multi-item draft sale |
| `GET` | `/:saleId` | View sale and its line items/payment records |

Create-sale accepts optional `customerId`, optional `prescriptionId`, a
non-negative `discountAmount`, and an `items` array containing `medicineId`
and positive `quantity`. Prices are loaded from active medicine records;
clients cannot set unit prices. The API uses decimal-safe integer arithmetic,
allocates a sale-level discount across lines, and creates the sale header and
items in one database transaction. It generates a unique transaction and
invoice number. An optional `Idempotency-Key` header (up to 100 characters)
returns the prior sale for an identical retry and rejects reuse for a different
request.

Sales start as `DRAFT`. This task does not deduct stock, verify prescription
eligibility, or record payment: those checks and finalization belong to BE-13
and BE-14. When a prescription is linked, it must belong to the selected
customer and at least one sale item must match its prescription item. Matched
sale lines store the prescription-item link.

The backend test suite uses mocked Prisma clients; run `npm test`. `npm run
build` checks the Express app syntax. A configured MySQL database and the
database owner's reviewed shared migration are required for live API calls.

## BE-13 and BE-14 sale fulfillment

All routes below expect `req.user.id` from authentication middleware.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/sales/:saleId/stock-deduction` | Validate prescription/stock rules, allocate saleable batches FEFO, deduct stock, and record stock movements |
| `POST` | `/api/v1/sales/:saleId/payments` | Ensure stock deduction, record a payment, calculate paid/balance/change, and complete a fully paid sale |
| `GET` | `/api/v1/sales/:saleId/bill` | Return bill/receipt data, line items, payments, paid amount, balance due, and change due |

BE-13 rejects expired batches, inactive batches, insufficient stock, unverified
prescriptions, prescription/customer mismatch, expired prescriptions, and
prescription-required quantities above the prescribed quantity. It allocates
the oldest unexpired batch first (FEFO), updates `BatchStock` atomically, creates
`SaleItemBatchAllocation` rows, and writes `StockMovement` records. Existing
allocations are replayed safely.

BE-14 accepts `CASH`, `CARD`, or `OTHER`, a positive `amount`, and optional
`reference`. Partial payments leave the sale `DRAFT`; a full or overpayment
changes it to `COMPLETED`. Overpayment is returned as `changeDue`. The bill
endpoint reads the database and includes payment history. This API does not
integrate an external card gateway; card payments are recorded as completed
when the caller confirms the external payment.

## BE-15 and BE-16 sales history, returns, and refunds

All routes below expect `req.user.id` from authentication middleware.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/sales/history` | Paginated completed/refunded sale history with search, status, customer, and date filters |
| `GET` | `/api/v1/sales/history/:saleId` | Completed sale detail with items and payment records |
| `GET` | `/api/v1/sales/:saleId/return-eligibility` | Remaining returnable quantity per batch allocation |
| `POST` | `/api/v1/sales/:saleId/returns` | Create a pending return request with reason and returned items |
| `GET` | `/api/v1/sales/returns` | Paginated return request history with search/status filters |
| `GET` | `/api/v1/sales/returns/:returnId` | Return request detail, items, and refund records |
| `POST` | `/api/v1/sales/returns/:returnId/process` | Approve/refund or reject a pending return |

BE-15 includes `COMPLETED`, `REFUNDED`, and `PARTIALLY_REFUNDED` sales.
Search matches transaction number, invoice number, or customer snapshot.
Date filters use `fromDate` and `toDate` in `YYYY-MM-DD` format.

BE-16 creates return requests against batch allocations, not just medicine
IDs. It calculates each requested refund from the original sale line total and
quantity. A return cannot exceed the quantity still eligible for that allocation.
Approval records a completed refund, updates the sale to `REFUNDED` or
`PARTIALLY_REFUNDED`, and processes stock by disposition:

- `RESTOCK` adds quantity to saleable stock.
- `QUARANTINE`, `DAMAGE`, and `EXPIRED` add quantity to quarantined stock.

The API records `StockMovement` rows for stock changes and rejects approval
when the refund exceeds completed payments available for refund.