import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  klSql?: ReturnType<typeof postgres>;
};

function client() {
  if (!globalForDb.klSql) {
    globalForDb.klSql = postgres(env.databaseUrl, { max: 8 });
  }
  return globalForDb.klSql;
}

export const db = drizzle(client(), { schema });
export { schema };
