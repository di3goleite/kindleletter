import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sources } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { inboundAddress, senderAddress } from "@/lib/kindle";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const userSources = await db.select().from(sources).where(eq(sources.userId, user.id));
  return (
    <SettingsForm
      user={user}
      sources={userSources}
      sender={senderAddress(user.id, env.sendDomain)}
      inbound={inboundAddress(user.id, env.inboundDomain)}
    />
  );
}
