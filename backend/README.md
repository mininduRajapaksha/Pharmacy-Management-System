# Pharmacy Management Backend

Express + Prisma ORM backend for the pharmacy management system.

## Setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to a MySQL database.
2. Install dependencies: `npm install`.
3. Generate Prisma Client: `npm run prisma:generate`.
4. Apply migrations: `npm run prisma:migrate`.
5. Seed test data: `npm run db:seed`.
6. Start the API: `npm run dev`.

The API listens on port `4000` by default.

## Employee API

- `POST /api/employees` — register an employee
- `GET /api/employees` — list, search (`search`), and filter (`role`, `status`)
- `GET /api/employees/:id` — employee details
- `PATCH /api/employees/:id` — update employee
- `PATCH /api/employees/:id/role` — assign a role
- `PATCH /api/employees/:id/status` — activate/deactivate
- `DELETE /api/employees/:id` — delete employee

Health checks are available at `/api/health` and `/api/health/db`.

## Medicine API

- `POST /api/medicines` — create a medicine
- `GET /api/medicines` — paginated search/filter by `search`, `categoryId`, `isActive`, and `stockAvailable`
- `GET /api/medicines/:id` — view medicine details and current stock
- `PATCH /api/medicines/:id` — update medicine data
- `PATCH /api/medicines/:id/status` — activate/deactivate a medicine

Medicine records store code, manufacturer, selling price, reorder level, prescription requirement, and active status.

## System Settings API

Settings endpoints require an authenticated role. Until the authentication middleware is connected, provide `x-user-role` for local API testing:

- `GET /api/settings` — allowed for `SUPER_ADMIN`, `ADMIN`, or `PHARMACY_MANAGER`
- `PUT /api/settings` — allowed for `SUPER_ADMIN` or `ADMIN`
- `PATCH /api/settings` — allowed for `SUPER_ADMIN` or `ADMIN`
