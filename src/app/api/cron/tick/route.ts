import { isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { isDue } from "@/lib/schedule";
import { buildEditionForUser } from "@/lib/pipeline/run";
import { deliverEdition } from "@/lib/deliver";
import { ensureRuntimeSecrets } from "@/lib/runtime-secrets";

export async function POST(request: Request) {
  await ensureRuntimeSecrets();
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${env.cronSecret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const now = new Date();
  const all = await db.select().from(users).where(isNull(users.deletedAt));
  const due = all.filter((user) => user.onboardedAt && isDue({
    timezone: user.timezone,
    deliveryHour: user.deliveryHour,
    deliveryMinute: user.deliveryMinute,
    cadence: user.cadence === "weekly" ? "weekly" : "daily",
    weeklyDay: user.weeklyDay,
    lastSentOn: user.lastSentOn,
  }, now));

  const results = [];
  for (const user of due) {
    try {
      const edition = await buildEditionForUser(user.id, { now });
      if (user.kindleEmail) await deliverEdition(user.id, edition.editionId, "kindle");
      results.push({ userId: user.id, ok: true });
    } catch (error) {
      results.push({ userId: user.id, ok: false, error: error instanceof Error ? error.message : "failed" });
    }
  }
  return Response.json({ due: due.length, results });
}
