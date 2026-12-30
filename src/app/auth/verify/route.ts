import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { magicLinks, users } from "@/lib/db/schema";
import { sha256 } from "@/lib/crypto";
import { createSession } from "@/lib/auth";
import { ensureRuntimeSecrets } from "@/lib/runtime-secrets";

export async function GET(request: Request) {
  await ensureRuntimeSecrets();
  const token = new URL(request.url).searchParams.get("token");
  if (!token) redirect("/login");
  const [link] = await db
    .select()
    .from(magicLinks)
    .where(and(eq(magicLinks.tokenHash, sha256(token)), isNull(magicLinks.usedAt)));
  if (!link || link.expiresAt.getTime() < Date.now()) redirect("/login");
  await db.update(magicLinks).set({ usedAt: new Date() }).where(eq(magicLinks.id, link.id));
  const [user] = await db.select().from(users).where(eq(users.email, link.email));
  if (!user) redirect("/login");
  await createSession(user.id);
  redirect(user.onboardedAt ? "/app" : "/onboarding");
}
