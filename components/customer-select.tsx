"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Field, Select } from "./fields";

type Props = { customers: { id: string; fullName: string }[]; selectedId: string };

export function CustomerSelect({ customers, selectedId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Field label="Sending as">
      <Select
        value={selectedId}
        disabled={pending}
        onChange={(event) => {
          const { value } = event.target;
          startTransition(() => router.push(`/?customer=${value}`));
        }}
      >
        {customers.map(({ id, fullName }) => (
          <option key={id} value={id}>
            {fullName}
          </option>
        ))}
      </Select>
    </Field>
  );
}
