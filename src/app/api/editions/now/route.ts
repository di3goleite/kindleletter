import { getCurrentUser } from "@/lib/auth";
import { buildEditionForUser } from "@/lib/pipeline/run";
import { deliverEdition } from "@/lib/deliver";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const edition = await buildEditionForUser(user.id);
    if (user.kindleEmail) {
      await deliverEdition(user.id, edition.editionId, "kindle");
    }
    return Response.json({ ok: true, editionId: edition.editionId, title: edition.title });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not build edition" }, { status: 500 });
  }
}
