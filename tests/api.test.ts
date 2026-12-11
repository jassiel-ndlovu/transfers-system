import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { GET as listTransfers } from "@/app/(api)/customers/[id]/transfers/route";
import { GET as health } from "@/app/(api)/health/route";
import { PATCH as cancel } from "@/app/(api)/transfers/[id]/cancel/route";
import { GET as getTransfer } from "@/app/(api)/transfers/[id]/route";
import { POST as createTransfer } from "@/app/(api)/transfers/route";
import { db } from "@/lib/db";

// connection() only works inside a running Next.js server.
vi.mock("next/server", () => ({ connection: async () => {} }));

const url = "http://localhost/";
const context = (id: string) => ({ params: Promise.resolve({ id }) });

const post = (body: unknown) =>
  createTransfer(
    new Request(url, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }),
  );
const get = (id: string) => getTransfer(new Request(url), context(id));
const patch = (id: string) => cancel(new Request(url, { method: "PATCH" }), context(id));
const list = (id: string, query = "") => listTransfers(new Request(url + query), context(id));

let customerId: string;
let otherCustomerId: string;
let recipientId: string;

const addCustomer = (name: string) =>
  db.customer.create({ data: { fullName: name, email: `${randomUUID()}@test.example` } });

const addTransfer = async () => (await post({ customerId, recipientId, amount: 100 })).json();

beforeAll(async () => {
  customerId = (await addCustomer("API Customer")).id;
  otherCustomerId = (await addCustomer("Other Customer")).id;
  recipientId = (await db.recipient.create({ data: { customerId, fullName: "API Recipient" } })).id;
});

// Remove only what these tests created.
afterAll(async () => {
  const ids = { in: [customerId, otherCustomerId] };
  await db.transfer.deleteMany({ where: { customerId: ids } });
  await db.recipient.deleteMany({ where: { customerId: ids } });
  await db.customer.deleteMany({ where: { id: ids } });
  await db.$disconnect();
});

describe("GET /health", () => {
  test("returns ok", async () => {
    const response = await health();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("returns 503 when the database can't be reached", async () => {
    const query = vi.spyOn(db, "$queryRaw").mockRejectedValueOnce(new Error("down"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await health()).status).toBe(503);
    query.mockRestore();
    log.mockRestore();
  });
});

describe("POST /transfers", () => {
  test("creates a PENDING transfer with the fee and total", async () => {
    const response = await post({ customerId, recipientId, amount: 250.5 });
    expect(response.status).toBe(201);

    const body = await response.json();
    expect(body).toMatchObject({
      customerId,
      recipientId,
      amount: 250.5,
      fee: 7.52,
      total: 258.02,
      status: "PENDING",
    });
    expect(await (await get(body.id)).json()).toEqual(body);
  });

  test("stores and returns the real creation time", async () => {
    const { id, createdAt } = await addTransfer();
    // Compare inside Postgres, so a timezone mix-up can't cancel itself out on the way back.
    const [row] = await db.$queryRaw<{ seconds: number }[]>`
      SELECT abs(extract(epoch FROM now() - created_at))::float AS seconds
      FROM transfers WHERE id = ${id}::uuid`;
    expect(row.seconds).toBeLessThan(60);
    expect(Math.abs(Date.now() - Date.parse(createdAt))).toBeLessThan(60_000);
  });

  test.each([10, 1000])("accepts an amount of %d", async (amount) => {
    expect((await post({ customerId, recipientId, amount })).status).toBe(201);
  });

  test.each([
    ["below the minimum", { amount: 9.99 }, "amount must be between 10 and 1000"],
    ["above the maximum", { amount: 1000.01 }, "amount must be between 10 and 1000"],
    ["sent as a string", { amount: "100" }, "amount must be a number"],
    ["missing", { amount: undefined }, "amount must be a number"],
    ["too precise", { amount: 10.001 }, "amount can't have more than 2 decimal places"],
  ])("rejects an amount that is %s", async (_case, overrides, error) => {
    const response = await post({ customerId, recipientId, ...overrides });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error });
  });

  test("rejects an unknown customer", async () => {
    const response = await post({ customerId: randomUUID(), recipientId, amount: 100 });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Customer does not exist" });
  });

  test("rejects another customer's recipient", async () => {
    const response = await post({ customerId: otherCustomerId, recipientId, amount: 100 });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Recipient does not belong to this customer" });
  });

  test.each(["{not json", "null", "[]", "{}"])("rejects the body %s", async (body) => {
    expect((await post(body)).status).toBe(400);
  });
});

describe("GET /transfers/{id}", () => {
  test.each([randomUUID(), "not-an-id"])("returns 404 for %s", async (id) => {
    expect((await get(id)).status).toBe(404);
  });
});

describe("PATCH /transfers/{id}/cancel", () => {
  test("cancels a PENDING transfer once", async () => {
    const { id } = await addTransfer();

    const response = await patch(id);
    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("CANCELLED");
    expect((await (await get(id)).json()).status).toBe("CANCELLED");

    expect((await patch(id)).status).toBe(409);
  });

  test.each(["PAID", "FAILED"] as const)("returns 409 for a %s transfer", async (status) => {
    const { id } = await addTransfer();
    await db.transfer.update({ where: { id }, data: { status } });
    expect((await patch(id)).status).toBe(409);
  });

  test("returns 404 for an unknown transfer", async () => {
    expect((await patch(randomUUID())).status).toBe(404);
  });
});

describe("GET /customers/{id}/transfers", () => {
  test("lists only that customer's transfers, newest first", async () => {
    await addTransfer();
    const newest = await addTransfer();

    const transfers = await (await list(customerId)).json();
    const dates = transfers.map((t: { createdAt: string }) => t.createdAt);
    expect(transfers[0].id).toBe(newest.id);
    expect(dates).toEqual([...dates].sort().reverse());

    expect(await (await list(otherCustomerId)).json()).toEqual([]);
  });

  test("filters by status", async () => {
    const { id } = await addTransfer();
    await patch(id);

    const transfers = await (await list(customerId, "?status=CANCELLED")).json();
    expect(transfers.map((t: { id: string }) => t.id)).toContain(id);
    expect(transfers.every((t: { status: string }) => t.status === "CANCELLED")).toBe(true);
  });

  test("rejects an unknown status", async () => {
    expect((await list(customerId, "?status=REFUNDED")).status).toBe(400);
  });

  test("returns 404 for an unknown customer", async () => {
    expect((await list(randomUUID())).status).toBe(404);
  });
});
