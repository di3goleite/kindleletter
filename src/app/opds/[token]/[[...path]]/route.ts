import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { editions, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { buildOpdsAtom, buildOpdsJson, OPDS_ATOM_TYPE, OPDS_JSON_TYPE } from "@/lib/opds";
import { parseEditionFile, tokensMatch } from "@/lib/opds-token";
import { epubToKepub, epubFilename, kepubFilename } from "@/lib/kepub";
import { readEpub } from "@/lib/storage";
import { deliveries } from "@/lib/db/schema";
import { newId } from "@/lib/ids";

async function userForToken(token: string) {
  if (!token || token.length < 16) return null;
  const [user] = await db.select().from(users).where(eq(users.opdsToken, token));
  if (!user || user.deletedAt || !tokensMatch(user.opdsToken, token)) return null;
  return user;
}

async function catalogEditions(userId: string) {
  return db
    .select()
    .from(editions)
    .where(and(eq(editions.userId, userId), eq(editions.status, "ready")))
    .orderBy(desc(editions.createdAt))
    .limit(30);
}

export async function GET(_request: Request, { params }: { params: Promise<{ token: string; path?: string[] }> }) {
  const { token, path = [] } = await params;
  const user = await userForToken(token);
  if (!user) return new Response("Not found", { status: 404 });

  if (path.length === 0 || (path.length === 1 && path[0] === "atom.xml")) {
    const rows = await catalogEditions(user.id);
    const xml = buildOpdsAtom({
      appUrl: env.appUrl,
      token,
      editions: rows
        .filter((row) => row.epubKey)
        .map((row) => ({
          id: row.id,
          title: row.title,
          updated: row.createdAt,
          editionNumber: row.editionNumber,
          language: user.language === "pt" ? "pt-BR" : "en",
        })),
      includeKepub: user.deviceType === "kobo",
    });
    return new Response(xml, { headers: { "content-type": OPDS_ATOM_TYPE, "cache-control": "private, max-age=60" } });
  }

  if (path.length === 1 && path[0] === "v2") {
    const rows = await catalogEditions(user.id);
    const json = buildOpdsJson({
      appUrl: env.appUrl,
      token,
      editions: rows
        .filter((row) => row.epubKey)
        .map((row) => ({
          id: row.id,
          title: row.title,
          updated: row.createdAt,
          editionNumber: row.editionNumber,
          language: user.language === "pt" ? "pt-BR" : "en",
        })),
      includeKepub: user.deviceType === "kobo",
    });
    return Response.json(json, { headers: { "content-type": OPDS_JSON_TYPE, "cache-control": "private, max-age=60" } });
  }

  if (path.length === 2 && path[0] === "editions") {
    const parsed = parseEditionFile(path[1] || "");
    if (!parsed) return new Response("Not found", { status: 404 });
    const [edition] = await db
      .select()
      .from(editions)
      .where(and(eq(editions.id, parsed.editionId), eq(editions.userId, user.id)));
    if (!edition?.epubKey) return new Response("Not found", { status: 404 });
    const bytes = await readEpub(edition.epubKey);
    const payload = parsed.format === "kepub" ? await epubToKepub(bytes) : bytes;
    await db.insert(deliveries).values({
      id: newId(),
      userId: user.id,
      editionId: edition.id,
      toAddress: `opds:${user.id}`,
      fromAddress: "opds",
      channel: "opds",
      format: parsed.format,
      status: "pulled",
    });
    return new Response(new Uint8Array(payload), {
      headers: {
        "content-type": "application/epub+zip",
        "content-disposition": `attachment; filename="${parsed.format === "kepub" ? kepubFilename(edition.title) : epubFilename(edition.title)}"`,
        "cache-control": "private, max-age=60",
      },
    });
  }

  return new Response("Not found", { status: 404 });
}
