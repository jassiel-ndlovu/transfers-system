"use client";

import { useActionState } from "react";
import { cancel } from "@/app/actions";

export function CancelButton({ id, recipient }: { id: string; recipient: string }) {
  const [state, action, pending] = useActionState(cancel, {});

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm(`Cancel the transfer to ${recipient}?`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        disabled={pending}
        aria-label={`Cancel transfer to ${recipient}`}
        className="cursor-pointer text-sm font-medium text-red-700 hover:underline disabled:opacity-60"
      >
        {pending ? "Cancelling…" : "Cancel"}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
