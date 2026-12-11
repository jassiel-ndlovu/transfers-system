// Database tasks. Uses pg rather than psql so it runs the same on Windows, CI and Docker.
import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import pg from "pg";

if (existsSync(".env")) loadEnvFile(".env");

// Imported after .env is loaded because it reads the environment straight away.
const { databaseMode, databaseUrl: url, databaseVariable } = await import("../lib/database-url.mjs");
if (!url) {
  console.error(`${databaseVariable} is not set. Copy .env.example to .env and fill it in.`);
  process.exit(1);
}

// Show dates and NUMERIC values exactly as Postgres returns them.
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, (value) => value);

const readSql = (name) => readFileSync(new URL(`../db/${name}.sql`, import.meta.url), "utf8");

async function withClient(connectionString, run) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

const runFile = (name) => withClient(url, (client) => client.query(readSql(name)));

async function create() {
  const target = new URL(url);
  const name = decodeURIComponent(target.pathname.slice(1));
  // A database can't be created from inside itself, so connect to the default one.
  target.pathname = "/postgres";
  await withClient(target.href, async (client) => {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
  });
}

async function drop() {
  // Guards against wiping a hosted database.
  const { hostname } = new URL(url);
  if (databaseMode !== "local" || !["localhost", "127.0.0.1", "db"].includes(hostname)) {
    throw new Error(`Refusing to reset a database on ${hostname}.`);
  }
  await withClient(url, (client) =>
    client.query("DROP TABLE IF EXISTS transfers, recipients, customers; DROP TYPE IF EXISTS transfer_status"),
  );
}

async function queries() {
  const sql = readSql("queries");
  const titles = sql.match(/^-- \([a-z]\).*$/gm);
  const results = await withClient(url, (client) => client.query(sql));
  results.forEach(({ rows }, i) => {
    console.log(`\n${titles[i].slice(3)}`);
    console.table(rows);
  });
}

const commands = {
  create,
  schema: () => runFile("schema"),
  seed: () => runFile("seed"),
  queries,
  setup: async () => {
    await create();
    await runFile("schema");
    await runFile("seed");
  },
  reset: async () => {
    await drop();
    await runFile("schema");
    await runFile("seed");
  },
};

const command = process.argv[2];
if (!commands[command]) {
  console.error(`Usage: node scripts/db.mjs <${Object.keys(commands).join("|")}>`);
  process.exit(1);
}

try {
  await commands[command]();
  console.log(`db ${command}: done (${databaseMode})`);
} catch (error) {
  console.error(`db ${command} failed: ${error.message || error.code}`);
  process.exit(1);
}
