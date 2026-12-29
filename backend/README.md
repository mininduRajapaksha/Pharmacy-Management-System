# MediPharm backend

Express API for pharmacy inventory, batches, suppliers, purchase orders, goods receipts, and inventory alerts. The API uses Prisma with a MySQL-compatible database.

## Requirements

- Node.js 22.12 or later
- MySQL or MariaDB running locally or on a reachable host

## Local setup

From the `backend` directory:

```powershell
Copy-Item .env.example .env
npm ci
```

Edit `.env` and set a database name, user, and password that exist in your database. `DATABASE_URL` is used by Prisma CLI commands; `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` are used by the application adapter. Keep both sets pointed at the same database. Set `CLIENT_URL` to the frontend origin and replace the example `JWT_SECRET` with a long random value. Keep `.env` private and out of Git.

Generate the Prisma client and apply the development migrations:

```powershell
npm run db:generate
npm run db:migrate
```

To create the initial administrator, set `ADMIN_EMAIL` and a unique
`ADMIN_PASSWORD` (at least 12 characters) in your private `.env`, then run:

```powershell
npm run db:seed-admin
```

Sign in from the frontend with that email and password. The API issues a
short-lived access token and rotates its refresh token in an HTTP-only cookie.
Never commit `.env` or use the example database or JWT values in production.

Run the API:

```powershell
npm run dev
```

The API listens on the port configured by `PORT` (default `5000`). Check `http://localhost:5000/api/health` for the health response. Stop the development server with `Ctrl+C`.

## Tests

```powershell
npm test
```

The unit suite does not require a live database. The health endpoint is public; inventory API routes require a valid bearer
token issued by the authentication endpoints.
