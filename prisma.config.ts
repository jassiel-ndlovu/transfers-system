import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "prisma/config";

// Prisma 7 no longer reads .env itself.
if (existsSync(".env")) loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  // `prisma generate` runs on install, before DATABASE_URL has to exist.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
