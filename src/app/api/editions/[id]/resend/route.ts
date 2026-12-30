import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { editions } from "@/lib/db/schema";
import { deliverEdition } from "@/lib/deliver";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const [edition] = await db.select().from(editions).where(and(eq(editions.id, id), eq(editions.userId, user.id)));
  if (!edition) return Response.json({ error: "Not found" }, { status: 404 });
  await deliverEdition(user.id, edition.id, "test");
  return Response.json({ ok: true });
}
