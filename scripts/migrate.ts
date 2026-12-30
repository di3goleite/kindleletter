import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { randomBytes } from "node:crypto";

const url = process.env.DATABASE_URL || "postgres://kindleletter:kindleletter@localhost:5432/kindleletter";
const sql = postgres(url, { max: 1 });
const dir = path.join(process.cwd(), "drizzle");
const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();
for (const file of files) {
  const migration = await readFile(path.join(dir, file), "utf8");
  await sql.unsafe(migration);
}

const missing = await sql<{ id: string }[]>`select id from users where opds_token is null`;
for (const row of missing) {
  const token = randomBytes(24).toString("base64url");
  await sql`update users set opds_token = ${token} where id = ${row.id}`;
}

await sql.end();
console.log("migrated");
