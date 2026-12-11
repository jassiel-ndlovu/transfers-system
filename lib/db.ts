import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    // Prisma reads and writes timestamps as UTC. Without this, a server set to Harare
    // time stores them two hours early.
    options: "-c timezone=UTC",
    // Fail fast so /health doesn't hang when the database is down.
    connectionTimeoutMillis: 5000,
  });
  return new PrismaClient({ adapter });
}

export const db = globalForDb.db ?? createClient();

// Hot reload would otherwise open a new connection pool on every change.
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
