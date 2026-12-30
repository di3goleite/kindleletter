import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";
import { env } from "@/lib/env";
import { newId } from "@/lib/ids";
import { newOpdsToken } from "@/lib/opds-token";
import { ensureDefaultTarget, ensureOpdsToken } from "@/lib/targets";

export async function GET() {
  if (!env.demoMode || process.env.NODE_ENV === "production" || process.env.CURSOR_APP_ID) {
    redirect("/login");
  }
  const email = "diego@kindleletter.local";
  let [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    const id = newId();
    await db.insert(users).values({
      id,
      email,
      name: "Diego",
      locale: "pt-BR",
      timezone: "America/Bahia",
      topics: ["ai", "startups", "brazil"],
      language: "both",
      kindleEmail: "diego@kindle.com",
      onboardedAt: new Date(),
      onboardingStep: "done",
      opdsToken: newOpdsToken(),
    });
    [user] = await db.select().from(users).where(eq(users.id, id));
  }
  if (user) {
    await ensureOpdsToken(user);
    await ensureDefaultTarget(user);
  }
  await createSession(user.id);
  redirect("/app");
}
