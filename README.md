# Wiremit transfers service

Customers send USD to their saved recipients. Built with Next.js, Prisma and PostgreSQL.

## Setup

Needs Node 22 and PostgreSQL 14 or later.

1. `npm install`
2. Copy `.env.example` to `.env` and set your Postgres password.
3. `npm run db:setup`

## Commands

| Command | What it does |
| --- | --- |
| `npm run db:setup` | Creates the database, tables and sample data |
| `npm run db:reset` | Rebuilds the tables and sample data (local only, deletes existing data) |
| `npm run db:queries` | Runs the three queries in `db/queries.sql` |
| `npm run db:check` | Checks the Prisma schema matches the database |
| `npm test` | Runs the tests (needs the database) |

## API

Start it with `npm run dev`, then call `http://localhost:3000`.

| Endpoint | Returns |
| --- | --- |
| `GET /health` | 200, or 503 if the database is down |
| `POST /transfers` | 201 with the new transfer, 400 for invalid input |
| `GET /transfers/{id}` | 200, or 404 |
| `PATCH /transfers/{id}/cancel` | 200, 404, or 409 if it isn't PENDING |
| `GET /customers/{id}/transfers?status=` | 200 newest first, 400 for a bad status, 404 for an unknown customer |

Errors look like `{ "error": "amount must be between 10 and 1000" }`. Sample IDs are in `db/seed.sql`.

In PowerShell:

```powershell
$body = @{
  customerId  = "10000000-0000-4000-8000-000000000001"
  recipientId = "20000000-0000-4000-8000-000000000001"
  amount      = 100
} | ConvertTo-Json
Invoke-RestMethod http://localhost:3000/transfers -Method Post -ContentType application/json -Body $body
```

Routes live in `app/(api)` and stay thin. The logic is in `lib/transfers.ts` and the input checks in `lib/validation.ts`.

## Assumptions

- A recipient belongs to one customer. The database rejects transfers to another customer's recipient.
- Monthly totals count every status, as the brief doesn't exclude any. The list in query (b) can be trimmed. The month starts at midnight in Harare.
- `POST /transfers` returns 400 for an unknown customer, since the ID is part of the input.
- The API has no authentication because the brief doesn't ask for it.
