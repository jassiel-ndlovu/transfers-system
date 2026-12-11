/** Picks the database from DATABASE_MODE: "local" (the default) or "remote" (Neon). */
export const databaseMode = process.env.DATABASE_MODE || "local";

const variables = { local: "DATABASE_URL", remote: "REMOTE_DATABASE_URL" };

// Stops a typo from quietly using the wrong database.
if (!Object.hasOwn(variables, databaseMode)) {
  throw new Error(`DATABASE_MODE must be "local" or "remote", not "${databaseMode}".`);
}

export const databaseVariable = variables[databaseMode];
export const databaseUrl = process.env[databaseVariable];
