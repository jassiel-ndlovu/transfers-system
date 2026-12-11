import { TransferStatus } from "./generated/prisma/enums";
import { ApiError } from "./http";

const MIN_AMOUNT = 10;
const MAX_AMOUNT = 1000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export type NewTransfer = { customerId: string; recipientId: string; amount: number };

// Postgres throws on malformed UUIDs, so check them before querying.
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function parseAmount(value: unknown): number {
  if (typeof value !== "number") throw new ApiError(400, "amount must be a number");
  if (value < MIN_AMOUNT || value > MAX_AMOUNT) {
    throw new ApiError(400, `amount must be between ${MIN_AMOUNT} and ${MAX_AMOUNT}`);
  }
  if (Math.round(value * 100) / 100 !== value) {
    throw new ApiError(400, "amount can't have more than 2 decimal places");
  }
  return value;
}

export function parseNewTransfer(body: unknown): NewTransfer {
  if (typeof body !== "object" || body === null) {
    throw new ApiError(400, "Request body must be a JSON object");
  }
  const { customerId, recipientId, amount } = body as Record<string, unknown>;
  if (!isUuid(customerId)) throw new ApiError(400, "customerId must be a valid ID");
  if (!isUuid(recipientId)) throw new ApiError(400, "recipientId must be a valid ID");
  return { customerId, recipientId, amount: parseAmount(amount) };
}

export function parseStatus(value: string | null): TransferStatus | undefined {
  if (value === null) return undefined;
  const statuses: string[] = Object.values(TransferStatus);
  if (!statuses.includes(value)) {
    throw new ApiError(400, `status must be one of ${statuses.join(", ")}`);
  }
  return value as TransferStatus;
}
