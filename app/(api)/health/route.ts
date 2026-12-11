import { connection } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  // Stops Next.js running this once at build time.
  await connection();

  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error(error);
    return Response.json({ status: "error", error: "Database is unreachable" }, { status: 503 });
  }
}
