import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { deliveries, emailEvents, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { newId } from "@/lib/ids";
import { ensureRuntimeSecrets } from "@/lib/runtime-secrets";

export async function POST(request: Request) {
  await ensureRuntimeSecrets();
  const auth = request.headers.get("authorization");
  if (!env.cronSecret || auth !== `Bearer ${env.cronSecret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { type?: string; email?: string; to?: string; error?: string };
  const kind = body.type || "event";
  await db.insert(emailEvents).values({
    id: newId(),
    kind,
    payload: body as Record<string, unknown>,
  });
  const address = (body.email || body.to || "").toLowerCase();
  if (kind.includes("bounce") && address) {
    const [user] = await db.select().from(users).where(eq(users.kindleEmail, address));
    if (user) {
      await db.insert(deliveries).values({
        id: newId(),
        userId: user.id,
        editionId: "bounce",
        toAddress: address,
        fromAddress: "webhook",
        status: "bounced",
        error: body.error || "bounce",
      });
    }
  }
  return Response.json({ ok: true });
}
