"use server";

import { refresh } from "next/cache";
import { ApiError } from "@/lib/http";
import { formatUsd } from "@/lib/money";
import { cancelTransfer, createTransfer } from "@/lib/transfers";
import { parseNewTransfer } from "@/lib/validation";

export type ActionState = { error?: string; success?: string };

function toState(error: unknown): ActionState {
  if (error instanceof ApiError) return { error: error.message };
  console.error(error);
  return { error: "Something went wrong. Please try again." };
}

// Uses the same checks as the API.
export async function sendMoney(_state: ActionState, form: FormData): Promise<ActionState> {
  try {
    const input = parseNewTransfer({
      customerId: form.get("customerId"),
      recipientId: form.get("recipientId"),
      amount: Number(form.get("amount")),
    });
    const { total } = await createTransfer(input);
    refresh();
    return { success: `Transfer created. Total to pay: ${formatUsd(total)}.` };
  } catch (error) {
    return toState(error);
  }
}

export async function cancel(_state: ActionState, form: FormData): Promise<ActionState> {
  try {
    await cancelTransfer(String(form.get("id")));
    return {};
  } catch (error) {
    return toState(error);
  } finally {
    // Also after a failure, as the status may have changed since the page loaded.
    refresh();
  }
}
