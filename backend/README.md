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