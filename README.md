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

## Assumptions

- A recipient belongs to one customer. The database rejects transfers to another customer's recipient.
- Monthly totals count every status, as the brief doesn't exclude any. The list in query (b) can be trimmed. The month starts at midnight in Harare.
