import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sources } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { inboundAddress, senderAddress } from "@/lib/kindle";
import { ensureDefaultTarget, ensureOpdsToken, listTargets } from "@/lib/targets";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  await ensureOpdsToken(user);
  await ensureDefaultTarget(user);
  const userSources = await db.select().from(sources).where(eq(sources.userId, user.id));
  const targets = await listTargets(user.id);
  return (
    <SettingsForm
      user={user}
      sources={userSources}
      sender={senderAddress(user.id, env.sendDomain)}
      inbound={inboundAddress(user.id, env.inboundDomain)}
      appUrl={env.appUrl}
      targets={targets}
    />
  );
}
