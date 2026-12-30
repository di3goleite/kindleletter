import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.join(process.cwd(), "data", "epubs");

export async function saveEpub(key: string, bytes: Buffer): Promise<string> {
  const filePath = path.join(ROOT, key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes);
  return key;
}

export async function readEpub(key: string): Promise<Buffer> {
  return readFile(path.join(ROOT, key));
}

export function epubKey(userId: string, editionId: string): string {
  return `${userId}/${editionId}.epub`;
}
