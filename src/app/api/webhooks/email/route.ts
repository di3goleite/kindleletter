import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { deliveries, emailEvents, users } from "@/lib/db/schema";
import { newId } from "@/lib/ids";

export async function POST(request: Request) {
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
