# Wiremit transfers service

Customers send USD to recipients they have saved. Wiremit charges 3% of the amount, with a minimum fee of USD 2.00. Built with Next.js, Prisma and PostgreSQL.

**Live site:** https://transfers-system.vercel.app, hosted on Vercel with a Neon database. It only holds sample data and has no login.

## Start the service

You need [Docker](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

This starts PostgreSQL, loads the tables and sample data, and serves the app at http://localhost:3000. Check the API at http://localhost:3000/health.

Stop it with `Ctrl+C`. To start again with fresh sample data:

```bash
docker compose down -v
docker compose up --build
```

## Try it

Open http://localhost:3000 to send, view and cancel transfers. There is no login, so pick a customer under "Sending as".

To use the API directly, run these in order. They are for PowerShell.

```powershell
$customer = "http://localhost:3000/customers/10000000-0000-4000-8000-000000000001"
$data = @{
  customerId  = "10000000-0000-4000-8000-000000000001"
  recipientId = "20000000-0000-4000-8000-000000000001"
  amount      = 100
}

# Create a transfer
$transfer = Invoke-RestMethod http://localhost:3000/transfers -Method Post -ContentType application/json -Body ($data | ConvertTo-Json)
$transfer

# Try an invalid amount. curl shows the error message, which Invoke-RestMethod hides.
$data.amount = 5
$data | ConvertTo-Json | curl.exe -s http://localhost:3000/transfers -H "Content-Type: application/json" --data-binary "@-"

# Cancel the transfer
Invoke-RestMethod "http://localhost:3000/transfers/$($transfer.id)/cancel" -Method Patch

# List the customer's cancelled transfers
Invoke-RestMethod "$customer/transfers?status=CANCELLED"
```

Run the three queries from Task 1:

```powershell
docker compose cp db/queries.sql db:/tmp/queries.sql
docker compose exec db psql -U postgres -d wiremit_transfers -f /tmp/queries.sql
```

## Endpoints

| Endpoint | Returns |
| --- | --- |
| `GET /health` | 200, or 503 if the database is down |
| `POST /transfers` | 201 with the new transfer, 400 for invalid input |
| `GET /transfers/{id}` | 200, or 404 |
| `PATCH /transfers/{id}/cancel` | 200, 404, or 409 if it isn't PENDING |
| `GET /customers/{id}/transfers?status=` | 200 newest first, 400 for a bad status, 404 for an unknown customer |

Errors look like `{ "error": "amount must be between 10 and 1000" }`. Sample IDs are in [db/seed.sql](db/seed.sql).

## Run it without Docker

You need Node 22 and PostgreSQL 14 or later.

1. `npm install`
2. Copy `.env.example` to `.env` and set your Postgres password in `DATABASE_URL`.
3. `npm run db:setup`
4. `npm run dev`

### Choosing a database

`DATABASE_MODE` in `.env` sets which database the app and the `db:` commands use. Restart the app after changing it.

| Mode | Uses |
| --- | --- |
| `local` (default) | `DATABASE_URL` |
| `remote` | `REMOTE_DATABASE_URL`, a [Neon](https://neon.tech) connection string |

To set up Neon, switch to `remote` and run `npm run db:setup` once. Docker and the tests always use a local database.

## Run the tests

With the steps above done, run:

```bash
npm test
```

GitHub Actions runs the tests and the Docker setup on every push.

| Command | What it does |
| --- | --- |
| `npm run db:setup` | Creates the database, tables and sample data |
| `npm run db:reset` | Deletes everything and reloads the sample data (local only) |
| `npm run db:queries` | Runs the queries in [db/queries.sql](db/queries.sql) |
| `npm run db:check` | Checks the Prisma schema matches the database |

## Where things are

| Path | Contents |
| --- | --- |
| `db/` | Tables, sample data and queries |
| `app/(api)/` | Endpoints |
| `app/page.tsx`, `components/` | Web page |
| `lib/` | Fee calculation, validation and transfer logic |
| `tests/` | Automated tests |

## Where I focused

Backend. Mistakes in a payments service cost people money, so I spent most of the time on correct amounts, clear validation and tests. The database enforces the main rules too: it rejects a bad amount, a wrong total, or a recipient who belongs to someone else.

The web page is small and uses the same logic and checks as the API. It follows the colours of wiremit.com, with Outfit in place of their paid font.

## Assumptions

- A customer can only send to their own recipients.
- Monthly totals in query (b) count every status, and the month starts at midnight in Harare.
- `POST /transfers` returns 400 for an unknown customer, since the ID is part of the input.
- Amounts can have at most 2 decimal places.

## What I would do next

- Add authentication. Anyone who can reach the API can currently see and cancel any transfer.
- Add idempotency keys, so a retried request doesn't create a second transfer.
- Encrypt personal details such as names and emails in the database.
- Record who changed a transfer's status and when.
- Split long transfer lists into pages.
