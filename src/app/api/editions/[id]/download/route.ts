import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { editions } from "@/lib/db/schema";
import { readEpub } from "@/lib/storage";
import { epubToKepub, epubFilename, kepubFilename } from "@/lib/kepub";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const [edition] = await db.select().from(editions).where(and(eq(editions.id, id), eq(editions.userId, user.id)));
  if (!edition?.epubKey) return new Response("Not found", { status: 404 });
  const format = new URL(request.url).searchParams.get("format");
  const bytes = await readEpub(edition.epubKey);
  if (format === "kepub") {
    const kepub = await epubToKepub(bytes);
    return new Response(new Uint8Array(kepub), {
      headers: {
        "content-type": "application/epub+zip",
        "content-disposition": `attachment; filename="${kepubFilename(edition.title)}"`,
      },
    });
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "application/epub+zip",
      "content-disposition": `attachment; filename="${epubFilename(edition.title)}"`,
    },
  });
}
