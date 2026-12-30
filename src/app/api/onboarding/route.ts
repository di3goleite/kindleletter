import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { defaultChannel, defaultLayout, isDeliveryChannel, isDeviceType, isLayoutPreset } from "@/lib/devices";
import { normalizeKindleEmail } from "@/lib/kindle";
import { normalizeKoboEmail } from "@/lib/kobo";
import { ensureOpdsToken, upsertPrimaryTarget } from "@/lib/targets";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as Record<string, unknown>;
  await ensureOpdsToken(user);

  const deviceType = isDeviceType(body.deviceType) ? body.deviceType : isDeviceType(user.deviceType) ? user.deviceType : "kindle";
  const kindle = typeof body.kindle === "string" ? normalizeKindleEmail(body.kindle) : user.kindleEmail;
  const kobo = typeof body.koboEmail === "string" ? normalizeKoboEmail(body.koboEmail) : user.koboEmail;
  const channel = isDeliveryChannel(body.channel) ? body.channel : isDeliveryChannel(user.koboChannel) ? user.koboChannel : defaultChannel(deviceType);
  const layout = isLayoutPreset(body.layoutPreset)
    ? body.layoutPreset
    : isLayoutPreset(user.layoutPreset)
      ? user.layoutPreset
      : defaultLayout(deviceType);

  await db
    .update(users)
    .set({
      topics: Array.isArray(body.topics) ? (body.topics as string[]) : user.topics,
      freeText: typeof body.freeText === "string" ? body.freeText : user.freeText,
      kindleEmail: kindle ?? user.kindleEmail,
      kindleStore: typeof body.store === "string" ? body.store : user.kindleStore,
      koboEmail: kobo ?? user.koboEmail,
      koboChannel: deviceType === "kobo" ? channel : user.koboChannel,
      deviceType,
      layoutPreset: layout,
      deliveryHour: typeof body.hour === "number" ? body.hour : user.deliveryHour,
      readingMinutes: typeof body.budget === "number" ? body.budget : user.readingMinutes,
      language: typeof body.language === "string" ? body.language : user.language,
      cadence: typeof body.cadence === "string" ? body.cadence : user.cadence,
      timezone: typeof body.timezone === "string" ? body.timezone : user.timezone,
      onboardingStep: typeof body.step === "string" ? body.step : user.onboardingStep,
      onboardedAt: body.finish ? new Date() : user.onboardedAt,
    })
    .where(eq(users.id, user.id));

  if (body.deviceType || body.kindle || body.koboEmail || body.channel || body.layoutPreset) {
    await upsertPrimaryTarget(
      { ...user, deviceType, kindleEmail: kindle ?? user.kindleEmail, koboEmail: kobo ?? user.koboEmail, koboChannel: channel, layoutPreset: layout },
      {
        deviceType,
        email: deviceType === "kobo" ? kobo : deviceType === "kindle" ? kindle : null,
        channel: deviceType === "kobo" ? channel : defaultChannel(deviceType),
        layoutPreset: layout,
      },
    );
  }

  return Response.json({ ok: true });
}
