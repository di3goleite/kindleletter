import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { emailEvents, savedItems, sources, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { newId } from "@/lib/ids";
import { ensureRuntimeSecrets } from "@/lib/runtime-secrets";

export async function POST(request: Request) {
  await ensureRuntimeSecrets();
  const auth = request.headers.get("authorization");
  if (!env.cronSecret || auth !== `Bearer ${env.cronSecret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as {
    to?: string;
    from?: string;
    subject?: string;
    text?: string;
    html?: string;
  };
  const to = body.to?.toLowerCase() || "";
  const match = /in-([a-z0-9]+)@/.exec(to);
  const userId = match?.[1];
  await db.insert(emailEvents).values({
    id: newId(),
    userId,
    kind: "inbound",
    payload: body as Record<string, unknown>,
  });
  if (!userId) return Response.json({ ok: true, ignored: true });
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return Response.json({ ok: true, ignored: true });

  const text = `${body.subject || ""}\n${body.text || ""}`;
  const urlMatch = text.match(/https?:\/\/[^\s]+/);
  if (urlMatch) {
    await db.insert(savedItems).values({
      id: newId(),
      userId,
      url: urlMatch[0],
      title: body.subject,
    });
  } else if (body.from) {
    await db.insert(sources).values({
      id: newId(),
      userId,
      title: body.subject || body.from,
      url: `mailto:${body.from}`,
      kind: "newsletter",
    });
  }
  return Response.json({ ok: true });
}
