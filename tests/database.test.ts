import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import pg from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";

if (existsSync(".env")) loadEnvFile(".env");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

let customerId: string;
let recipientId: string;
let otherCustomerId: string;

async function addCustomer(email: string): Promise<string> {
  const { rows } = await client.query(
    "INSERT INTO customers (full_name, email) VALUES ('Test Customer', $1) RETURNING id",
    [email],
  );
  return rows[0].id;
}

function addTransfer(overrides: Record<string, unknown> = {}) {
  const row = { customerId, recipientId, amount: 100, fee: 3, total: 103, status: "PENDING", ...overrides };
  return client.query(
    `INSERT INTO transfers (customer_id, recipient_id, amount, fee, total, status)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [row.customerId, row.recipientId, row.amount, row.fee, row.total, row.status],
  );
}

beforeAll(() => client.connect());
afterAll(() => client.end());

// Each test is rolled back, so sample data is left alone.
beforeEach(async () => {
  await client.query("BEGIN");
  customerId = await addCustomer("owner@test.example");
  otherCustomerId = await addCustomer("other@test.example");
  const { rows } = await client.query(
    "INSERT INTO recipients (customer_id, full_name) VALUES ($1, 'Test Recipient') RETURNING id",
    [customerId],
  );
  recipientId = rows[0].id;
});
afterEach(() => client.query("ROLLBACK"));

test("accepts a valid transfer", async () => {
  const { rows } = await addTransfer();
  expect(rows[0]).toMatchObject({ amount: "100.00", total: "103.00", status: "PENDING" });
});

test("accepts the amount limits", async () => {
  await addTransfer({ amount: 10, fee: 2, total: 12 });
  await addTransfer({ amount: 1000, fee: 30, total: 1030 });
});

test.each([9.99, 1000.01])("rejects an amount of %s", async (amount) => {
  const total = (amount + 3).toFixed(2);
  await expect(addTransfer({ amount, total })).rejects.toThrow("transfers_amount_check");
});

test("rejects a total that isn't amount plus fee", async () => {
  await expect(addTransfer({ total: 100 })).rejects.toThrow("transfers_total_check");
});

test("rejects an unknown status", async () => {
  await expect(addTransfer({ status: "REFUNDED" })).rejects.toThrow("invalid input value for enum");
});

test("rejects a recipient owned by another customer", async () => {
  await expect(addTransfer({ customerId: otherCustomerId })).rejects.toThrow("transfers_recipient_owner_fkey");
});
