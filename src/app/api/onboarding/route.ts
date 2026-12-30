import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { normalizeKindleEmail } from "@/lib/kindle";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as Record<string, unknown>;
  const kindle = typeof body.kindle === "string" ? normalizeKindleEmail(body.kindle) : user.kindleEmail;
  await db
    .update(users)
    .set({
      topics: Array.isArray(body.topics) ? (body.topics as string[]) : user.topics,
      freeText: typeof body.freeText === "string" ? body.freeText : user.freeText,
      kindleEmail: kindle ?? user.kindleEmail,
      kindleStore: typeof body.store === "string" ? body.store : user.kindleStore,
      deliveryHour: typeof body.hour === "number" ? body.hour : user.deliveryHour,
      readingMinutes: typeof body.budget === "number" ? body.budget : user.readingMinutes,
      language: typeof body.language === "string" ? body.language : user.language,
      cadence: typeof body.cadence === "string" ? body.cadence : user.cadence,
      timezone: typeof body.timezone === "string" ? body.timezone : user.timezone,
      onboardingStep: typeof body.step === "string" ? body.step : user.onboardingStep,
      onboardedAt: body.finish ? new Date() : user.onboardedAt,
    })
    .where(eq(users.id, user.id));
  return Response.json({ ok: true });
}
