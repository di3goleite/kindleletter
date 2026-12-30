import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { epubFiles } from "./db/schema";

const ROOT = path.join(process.cwd(), "data", "epubs");

export async function saveEpub(key: string, bytes: Buffer): Promise<string> {
  const filePath = path.join(ROOT, key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes);
  await db
    .insert(epubFiles)
    .values({ key, bytes: bytes.toString("base64") })
    .onConflictDoUpdate({
      target: epubFiles.key,
      set: { bytes: bytes.toString("base64") },
    });
  return key;
}

export async function readEpub(key: string): Promise<Buffer> {
  try {
    return await readFile(path.join(ROOT, key));
  } catch {
    const [row] = await db.select().from(epubFiles).where(eq(epubFiles.key, key));
    if (!row) throw new Error("EPUB not found");
    return Buffer.from(row.bytes, "base64");
  }
}

export function epubKey(userId: string, editionId: string): string {
  return `${userId}/${editionId}.epub`;
}
