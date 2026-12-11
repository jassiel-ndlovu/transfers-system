import { Suspense } from "react";
import { CustomerSelect } from "@/components/customer-select";
import { SendForm } from "@/components/send-form";
import { TransferList } from "@/components/transfer-list";
import { listCustomers } from "@/lib/customers";
import { TransferStatus } from "@/lib/generated/prisma/enums";
import { listCustomerTransfers } from "@/lib/transfers";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 py-8">
      <header className="flex flex-col gap-6">
        <p className="text-3xl font-semibold">
          wiremit <span className="text-brand">transfers</span>
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Send money in USD</h1>
      </header>
      <main>
        <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
          <Dashboard searchParams={searchParams} />
        </Suspense>
      </main>
      <footer className="mt-auto text-sm text-slate-500">
        Note that this site is a reproduction of Wiremit&apos;s version transfers system completed as part of the graduate trainee practical. This is not an official Wiremit product, and no real money is involved in the demonstration.
      </footer>
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  const customers = await listCustomers();
  // Stands in for the signed-in user until there's a login.
  const customer = customers.find(({ id }) => id === params.customer) ?? customers[0];
  if (!customer) return <p>No customers yet. Run npm run db:setup to add sample data.</p>;

  const status = Object.values(TransferStatus).find((value) => value === params.status);
  const transfers = await listCustomerTransfers(customer.id, status);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <div className="rounded-[2.25rem] bg-navy p-1.5">
        <div className="flex flex-col gap-5 rounded-[2rem] border-2 border-brand bg-white p-6 sm:p-10">
          <CustomerSelect customers={customers} selectedId={customer.id} />
          <SendForm key={customer.id} customerId={customer.id} recipients={customer.recipients} />
        </div>
      </div>
      <TransferList
        customerId={customer.id}
        status={status}
        recipients={customer.recipients}
        transfers={transfers}
      />
    </div>
  );
}
