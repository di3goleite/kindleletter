import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { emailEvents, savedItems, sources, users } from "@/lib/db/schema";
import { newId } from "@/lib/ids";

export async function POST(request: Request) {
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
