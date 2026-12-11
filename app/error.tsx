"use client";

export default function ErrorPage() {
  return (
    <main className="m-auto p-8 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-slate-500">Check that the database is running, then reload the page.</p>
    </main>
  );
}
