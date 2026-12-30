import { getCurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { opdsCatalogUrl } from "@/lib/opds-token";
import { rotateOpdsToken } from "@/lib/targets";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const token = await rotateOpdsToken(user.id);
  return Response.json({ ok: true, token, url: opdsCatalogUrl(env.appUrl, token) });
}
