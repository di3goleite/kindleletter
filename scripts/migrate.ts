import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL || "postgres://kindleletter:kindleletter@localhost:5432/kindleletter";
const sql = postgres(url, { max: 1 });
const migration = await readFile(new URL("../drizzle/0000_init.sql", import.meta.url), "utf8");
await sql.unsafe(migration);
await sql.end();
console.log("migrated");
