import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer reads .env itself.
if (existsSync(".env")) loadEnvFile(".env");

// Imported after .env is loaded because it reads the environment straight away.
const { databaseUrl } = await import("./lib/database-url.mjs");

export default defineConfig({
  schema: "prisma/schema.prisma",
  // `prisma generate` runs on install, before a database URL has to exist.
  datasource: { url: databaseUrl ?? "" },
});
