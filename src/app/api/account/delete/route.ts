import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getCurrentUser, destroySession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  cloudAccounts,
  deliveries,
  deviceTargets,
  editionArticles,
  editions,
  feedbackEvents,
  savedItems,
  sentUrls,
  sessions,
  sources,
  users,
} from "@/lib/db/schema";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await db.delete(sources).where(eq(sources.userId, user.id));
  await db.delete(savedItems).where(eq(savedItems.userId, user.id));
  await db.delete(editionArticles).where(eq(editionArticles.userId, user.id));
  await db.delete(editions).where(eq(editions.userId, user.id));
  await db.delete(deliveries).where(eq(deliveries.userId, user.id));
  await db.delete(feedbackEvents).where(eq(feedbackEvents.userId, user.id));
  await db.delete(sentUrls).where(eq(sentUrls.userId, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await db.delete(deviceTargets).where(eq(deviceTargets.userId, user.id));
  await db.delete(cloudAccounts).where(eq(cloudAccounts.userId, user.id));
  await db.update(users).set({
    deletedAt: new Date(),
    email: `deleted-${user.id}@invalid.local`,
    kindleEmail: null,
    koboEmail: null,
    opdsToken: null,
  }).where(eq(users.id, user.id));
  await destroySession();
  redirect("/");
}
