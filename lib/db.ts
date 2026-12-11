import { PrismaPg } from "@prisma/adapter-pg";
import { databaseMode, databaseUrl } from "./database-url.mjs";
import { PrismaClient } from "./generated/prisma/client";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({
    connectionString: databaseUrl,
    // Prisma reads and writes timestamps as UTC. Without this, a server set to Harare
    // time stores them two hours early. Neon is already on UTC and its pooler rejects this.
    options: databaseMode === "local" ? "-c timezone=UTC" : undefined,
    // Fail fast so /health doesn't hang when the database is down.
    connectionTimeoutMillis: 5000,
  });
  return new PrismaClient({ adapter });
}

export const db = globalForDb.db ?? createClient();

// Hot reload would otherwise open a new connection pool on every change.
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
