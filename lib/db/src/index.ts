import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const dbUrl = new URL(process.env.DATABASE_URL);

console.log("DATABASE HOST:", dbUrl.hostname);
console.log("DATABASE PORT:", dbUrl.port);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
export const db = drizzle(pool, { schema });

export async function verifyDatabaseReady(): Promise<void> {
  const result = await db.execute(
    sql`SELECT
      to_regclass('public.products') AS products_table,
      to_regclass('public.categories') AS categories_table;`,
  );

  if (!result.rows[0]?.products_table) {
    throw new Error(
      "Supabase database is reachable, but the required products table is missing. Run your SQL migrations before starting the app.",
    );
  }

  if (!result.rows[0]?.categories_table) {
    throw new Error(
      "Supabase database is reachable, but the required categories table is missing. Run your SQL migrations before starting the app.",
    );
  }
}

export * from "./schema";
