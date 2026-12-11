import Link from "next/link";
import { TransferStatus } from "@/lib/generated/prisma/enums";
import { formatUsd } from "@/lib/money";
import type { listCustomerTransfers } from "@/lib/transfers";
import { CancelButton } from "./cancel-button";

const badges: Record<TransferStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PAID: "bg-mint text-green-800",
  FAILED: "bg-red-50 text-red-700",
  CANCELLED: "bg-slate-100 text-slate-600",
};

const dates = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Harare",
});

type Props = {
  customerId: string;
  status?: TransferStatus;
  recipients: { id: string; fullName: string }[];
  transfers: Awaited<ReturnType<typeof listCustomerTransfers>>;
};

export function TransferList({ customerId, status, recipients, transfers }: Props) {
  const names = new Map(recipients.map(({ id, fullName }) => [id, fullName]));

  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-2xl font-semibold">Transfers</h2>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {[undefined, ...Object.values(TransferStatus)].map((option) => (
          <Link
            key={option ?? "ALL"}
            href={`/?customer=${customerId}${option ? `&status=${option}` : ""}`}
            aria-current={option === status ? "page" : undefined}
            className="rounded-full border border-brand/35 bg-mint px-4 py-1.5 text-sm font-medium capitalize aria-[current]:border-brand aria-[current]:bg-brand"
          >
            {(option ?? "ALL").toLowerCase()}
          </Link>
        ))}
      </nav>

      {transfers.length === 0 && <p className="text-slate-500">No transfers to show.</p>}

      <ul className="flex flex-col gap-3">
        {transfers.map(({ id, recipientId, amount, fee, total, status, createdAt }) => {
          const recipient = names.get(recipientId) ?? "Unknown recipient";
          return (
            <li key={id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <p className="font-semibold">{recipient}</p>
                <p className="text-sm text-slate-500">{dates.format(createdAt)}</p>
                <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badges[status]}`}>
                  {status.toLowerCase()}
                </span>
              </div>
              <div className="text-right">
                <p className="font-semibold">{formatUsd(total)}</p>
                <p className="text-sm text-slate-500">
                  {formatUsd(amount)} + {formatUsd(fee)} fee
                </p>
                {status === "PENDING" && <CancelButton id={id} recipient={recipient} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
