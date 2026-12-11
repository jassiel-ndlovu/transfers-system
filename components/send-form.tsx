"use client";

import { useActionState, useState } from "react";
import { sendMoney } from "@/app/actions";
import { calculateFee } from "@/lib/fees";
import { formatUsd } from "@/lib/money";
import { Field, Input, Select } from "./fields";

type Props = { customerId: string; recipients: { id: string; fullName: string }[] };

export function SendForm({ customerId, recipients }: Props) {
  const [state, action, pending] = useActionState(sendMoney, {});
  // Controlled, so React doesn't clear what was typed after a failed submit.
  const [amount, setAmount] = useState("100");
  const [recipientId, setRecipientId] = useState(recipients[0]?.id ?? "");

  if (recipients.length === 0) {
    return <p className="rounded-2xl bg-mint p-4 text-sm">This customer has no saved recipients yet.</p>;
  }

  const value = Number(amount);
  const valid = value >= 10 && value <= 1000;
  const fee = calculateFee(value);

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="customerId" value={customerId} />

      <Field label="You send (USD)">
        <Input
          name="amount"
          type="number"
          inputMode="decimal"
          min="10"
          max="1000"
          step="0.01"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </Field>

      <Field label="Send to">
        <Select name="recipientId" value={recipientId} onChange={(event) => setRecipientId(event.target.value)}>
          {recipients.map(({ id, fullName }) => (
            <option key={id} value={id}>
              {fullName}
            </option>
          ))}
        </Select>
      </Field>

      <dl className="flex flex-col gap-3 text-sm text-slate-500">
        <div className="flex items-baseline justify-between">
          <dt>Our fee</dt>
          <dd className="font-semibold text-navy">{valid ? formatUsd(fee) : "–"}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt>Total to pay</dt>
          <dd className="text-2xl font-semibold text-brand">{valid ? formatUsd(value + fee) : "–"}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt>Total to receive</dt>
          <dd className="text-2xl font-semibold text-navy">{valid ? formatUsd(value) : "–"}</dd>
        </div>
      </dl>

      <button
        disabled={pending}
        className="h-14 cursor-pointer rounded-full bg-brand text-base font-semibold text-white hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send Money Now"}
      </button>

      <div aria-live="polite" className="text-sm font-medium">
        {state.error && <p className="rounded-xl bg-red-50 p-3 text-red-700">{state.error}</p>}
        {state.success && <p className="rounded-xl bg-mint p-3">{state.success}</p>}
      </div>
    </form>
  );
}
