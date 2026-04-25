import "dotenv/config";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ?? "postgres://guardready:guardready@localhost:5432/guardready";

const globalForDb = globalThis as unknown as { __pg?: ReturnType<typeof postgres> };

export const sql = globalForDb.__pg ?? postgres(connectionString, { max: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.__pg = sql;

export const db = drizzle(sql, { schema });
export { schema };
