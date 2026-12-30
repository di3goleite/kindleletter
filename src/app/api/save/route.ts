import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { savedItems } from "@/lib/db/schema";
import { newId } from "@/lib/ids";
import { assertPublicHttpUrl } from "@/lib/ssrf";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as { url?: string; title?: string };
  if (!body.url) return Response.json({ error: "URL required" }, { status: 400 });
  try {
    await assertPublicHttpUrl(body.url);
  } catch {
    return Response.json({ error: "Invalid URL" }, { status: 400 });
  }
  await db.insert(savedItems).values({
    id: newId(),
    userId: user.id,
    url: body.url,
    title: body.title,
  });
  return Response.json({ ok: true });
}
