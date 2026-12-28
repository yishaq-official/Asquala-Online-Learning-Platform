import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as authSchema from "./schema/auth";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is missing.");
}

// Preserve connection instance across hot-reloading in development
const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

const poolMax = Number(process.env.DB_POOL_MAX ?? 5);
const prepareStatements = process.env.DB_PREPARE !== "false";

const client =
  globalForDb.conn ??
  postgres(connectionString, {
    max: Number.isFinite(poolMax) && poolMax > 0 ? poolMax : 5,
    prepare: prepareStatements,
    idle_timeout: 20,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.conn = client;
}

export const db = drizzle(client, { schema: { ...authSchema } });
