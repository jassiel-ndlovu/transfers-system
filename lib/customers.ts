import { db } from "./db";

/** Customers with their saved recipients, in name order. */
export function listCustomers() {
  return db.customer.findMany({
    select: {
      id: true,
      fullName: true,
      recipients: { select: { id: true, fullName: true }, orderBy: { fullName: "asc" } },
    },
    orderBy: { fullName: "asc" },
  });
}
