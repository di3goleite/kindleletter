import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sources } from "@/lib/db/schema";
import { discoverFeed } from "@/lib/pipeline/extract";
import { newId } from "@/lib/ids";
import { assertPublicHttpUrl } from "@/lib/ssrf";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(sources).where(eq(sources.userId, user.id));
  return Response.json({ sources: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as { url?: string };
  if (!body.url) return Response.json({ error: "URL required" }, { status: 400 });
  try {
    await assertPublicHttpUrl(body.url);
    const discovered = await discoverFeed(body.url);
    const feedUrl = discovered?.feedUrl || body.url;
    const title = discovered?.title || new URL(body.url).hostname;
    const kind = body.url.includes("substack.com") ? "substack" : "rss";
    await db.insert(sources).values({
      id: newId(),
      userId: user.id,
      title,
      url: body.url,
      feedUrl,
      kind,
    });
    return Response.json({ ok: true, title, feedUrl });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not add source" }, { status: 400 });
  }
}
