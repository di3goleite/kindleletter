import { getCurrentUser } from "@/lib/auth";
import { buildEditionForUser } from "@/lib/pipeline/run";
import { deliverEdition } from "@/lib/deliver";
import { env } from "@/lib/env";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const edition = await buildEditionForUser(user.id, { test: true });
    let mocked = env.emailMode === "console";
    if (user.kindleEmail) {
      const result = await deliverEdition(user.id, edition.editionId, "test");
      mocked = result.mocked;
    }
    return Response.json({
      ok: true,
      editionId: edition.editionId,
      mocked,
      download: `${env.appUrl}/api/editions/${edition.editionId}/download`,
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Test failed" }, { status: 500 });
  }
}
