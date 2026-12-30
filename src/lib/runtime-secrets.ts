import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { appSecrets } from "./db/schema";
import { env, published } from "./env";

async function loadOrCreate(name: string, current: string): Promise<string> {
  if (current) return current;
  if (!published) return current;
  const [existing] = await db.select().from(appSecrets).where(eq(appSecrets.name, name));
  if (existing?.value) return existing.value;
  const value = randomBytes(32).toString("hex");
  await db.insert(appSecrets).values({ name, value }).onConflictDoNothing();
  const [stored] = await db.select().from(appSecrets).where(eq(appSecrets.name, name));
  return stored?.value || value;
}

export async function ensureRuntimeSecrets() {
  env.authSecret = await loadOrCreate("AUTH_SECRET", env.authSecret);
  env.cronSecret = await loadOrCreate("CRON_SECRET", env.cronSecret);
}
