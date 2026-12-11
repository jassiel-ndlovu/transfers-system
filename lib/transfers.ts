import { db } from "./db";
import { calculateFee } from "./fees";
import { Prisma, type Transfer, type TransferStatus } from "./generated/prisma/client";
import { ApiError } from "./http";
import { isUuid, type NewTransfer } from "./validation";

// Prisma's Decimal serialises to a string, so convert money to plain numbers.
function toResponse({ amount, fee, total, ...rest }: Transfer) {
  return { ...rest, amount: amount.toNumber(), fee: fee.toNumber(), total: total.toNumber() };
}

export async function createTransfer({ customerId, recipientId, amount }: NewTransfer) {
  const customer = await db.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new ApiError(400, "Customer does not exist");

  const recipient = await db.recipient.findFirst({ where: { id: recipientId, customerId } });
  if (!recipient) throw new ApiError(400, "Recipient does not belong to this customer");

  const fee = calculateFee(amount);
  const total = new Prisma.Decimal(amount).plus(fee);
  return toResponse(await db.transfer.create({ data: { customerId, recipientId, amount, fee, total } }));
}

export async function getTransfer(id: string) {
  const transfer = isUuid(id) ? await db.transfer.findUnique({ where: { id } }) : null;
  if (!transfer) throw new ApiError(404, "Transfer not found");
  return toResponse(transfer);
}

export async function cancelTransfer(id: string) {
  const transfer = await getTransfer(id);

  // Check and update in one statement, so a transfer paid in the meantime can't be cancelled.
  const { count } = await db.transfer.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  if (count === 0) throw new ApiError(409, "Only PENDING transfers can be cancelled");

  return { ...transfer, status: "CANCELLED" };
}

export async function listCustomerTransfers(customerId: string, status?: TransferStatus) {
  const customer = isUuid(customerId)
    ? await db.customer.findUnique({ where: { id: customerId } })
    : null;
  if (!customer) throw new ApiError(404, "Customer not found");

  const transfers = await db.transfer.findMany({
    where: { customerId, status },
    orderBy: { createdAt: "desc" },
  });
  return transfers.map(toResponse);
}
