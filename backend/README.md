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
