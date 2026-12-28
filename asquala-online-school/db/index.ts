import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is missing.");
}

// Preserve connection instance across hot-reloading in development
const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

const isSupabase =
  connectionString.includes("supabase.co") ||
  connectionString.includes("pooler.supabase.com");
const isTransactionPooler =
  connectionString.includes("pooler.supabase.com") &&
  connectionString.includes(":6543");

const poolMax = Number(process.env.DB_POOL_MAX ?? 5);
const prepareStatements =
  process.env.DB_PREPARE !== undefined
    ? process.env.DB_PREPARE !== "false"
    : !isTransactionPooler;

const client =
  globalForDb.conn ??
  postgres(connectionString, {
    max: Number.isFinite(poolMax) && poolMax > 0 ? poolMax : 5,
    prepare: prepareStatements,
    ...(isSupabase ? { ssl: "require" } : {}),
    idle_timeout: 20,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.conn = client;
}

export const db = drizzle(client, { schema });
