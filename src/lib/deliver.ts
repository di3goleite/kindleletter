import { eq } from "drizzle-orm";
import { db } from "./db";
import { deliveries, editions, users } from "./db/schema";
import { env } from "./env";
import { sendEmail } from "./email";
import { senderAddress } from "./kindle";
import { readEpub } from "./storage";
import { newId } from "./ids";
import { localDateKey } from "./schedule";
import { epubToKepub, epubFilename, kepubFilename } from "./kepub";
import { dropCloudFile } from "./cloud";
import { planDelivery } from "./delivery-plan";
import { ensureDefaultTarget, ensureOpdsToken, getCloudAccount, listTargets } from "./targets";
import { isLayoutPreset } from "./devices";

async function recordDelivery(input: {
  userId: string;
  editionId: string;
  toAddress: string;
  fromAddress: string;
  channel: string;
  format: string;
  status: string;
  providerId?: string;
  error?: string;
}) {
  await db.insert(deliveries).values({
    id: newId(),
    userId: input.userId,
    editionId: input.editionId,
    toAddress: input.toAddress,
    fromAddress: input.fromAddress,
    channel: input.channel,
    format: input.format,
    status: input.status,
    providerId: input.providerId,
    error: input.error,
  });
}

export async function deliverEdition(userId: string, editionId: string, kind: "kindle" | "test" = "kindle") {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  const [edition] = await db.select().from(editions).where(eq(editions.id, editionId));
  if (!user || !edition || !edition.epubKey) throw new Error("Edition not ready");

  await ensureOpdsToken(user);
  const storedTargets = await listTargets(user.id);
  const targets = storedTargets.length > 0 ? storedTargets : await ensureDefaultTarget(user);
  const plan = planDelivery({
    deviceType: user.deviceType,
    kindleEmail: user.kindleEmail,
    koboEmail: user.koboEmail,
    koboChannel: user.koboChannel,
    targets,
  });

  if (plan.length === 0) throw new Error("No delivery target configured");

  const from = senderAddress(user.id, env.sendDomain);
  const bytes = await readEpub(edition.epubKey);
  const download = `${env.appUrl}/api/editions/${edition.id}/download`;
  const kepubDownload = `${download}?format=kepub`;
  const subject = edition.title;
  const layout = isLayoutPreset(edition.layoutPreset) ? edition.layoutPreset : "standard";

  let kepubBytes: Buffer | null = null;
  const kepub = async () => {
    if (!kepubBytes) kepubBytes = await epubToKepub(bytes);
    return kepubBytes;
  };

  let mocked = env.emailMode === "console";
  let lastError: string | null = null;
  let pushed = 0;

  for (const target of plan) {
    try {
      if (target.channel === "email") {
        const to = target.email || (target.deviceType === "kobo" ? user.koboEmail : user.kindleEmail);
        if (!to) throw new Error(target.deviceType === "kobo" ? "Kobo address missing" : "Kindle address missing");
        const text = [
          user.locale === "pt-BR"
            ? `Sua edição chegou. Se o leitor não receber, baixe aqui: ${download}`
            : `Your edition is ready. If the reader does not receive it, download it here: ${download}`,
          "",
          target.deviceType === "kobo"
            ? "Kobo Cloud / Send to Kobo accepts standard EPUB. Drive, Dropbox, and USB can use KEPUB."
            : "Kindle Letter is not affiliated with Amazon. Kindle is a trademark of Amazon.",
        ].join("\n");
        const result = await sendEmail({
          to,
          from: `Kindle Letter <${from}>`,
          subject,
          text,
          attachments: [
            {
              filename: epubFilename(edition.title),
              content: bytes,
              contentType: "application/epub+zip",
            },
          ],
        });
        await recordDelivery({
          userId,
          editionId,
          toAddress: to,
          fromAddress: from,
          channel: target.deviceType === "kobo" ? "kobo_email" : "kindle_email",
          format: "epub",
          status: env.emailMode === "console" ? "mocked" : "sent",
          providerId: result.id,
        });
        pushed += 1;
        mocked = mocked || env.emailMode === "console";
      } else if (target.channel === "drive" || target.channel === "dropbox") {
        const provider = target.channel === "drive" ? "google_drive" : "dropbox";
        const account = await getCloudAccount(user.id, provider);
        const file = await kepub();
        const drop = await dropCloudFile({
          provider,
          filename: kepubFilename(edition.title),
          bytes: file,
          accessToken: account?.accessToken,
          mock: account?.mock || !account,
        });
        await recordDelivery({
          userId,
          editionId,
          toAddress: drop.path,
          fromAddress: provider,
          channel: target.channel === "drive" ? "kobo_drive" : "kobo_dropbox",
          format: "kepub",
          status: drop.mocked ? "mocked" : "sent",
          providerId: drop.providerId,
        });
        pushed += 1;
        mocked = mocked || drop.mocked;
      } else {
        await recordDelivery({
          userId,
          editionId,
          toAddress: `opds:${user.id}`,
          fromAddress: "opds",
          channel: "opds",
          format: "epub",
          status: "ready",
          providerId: layout,
        });
        mocked = true;
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : "send failed";
      await recordDelivery({
        userId,
        editionId,
        toAddress: target.email || target.channel,
        fromAddress: from,
        channel: `${target.deviceType}_${target.channel}`,
        format: target.format,
        status: "failed",
        error: lastError,
      });
    }
  }

  if (pushed === 0 && lastError && plan.every((item) => item.push)) {
    await db.update(editions).set({ sendStatus: "failed", sendError: lastError }).where(eq(editions.id, editionId));
    throw new Error(lastError);
  }

  await db
    .update(editions)
    .set({
      sentAt: new Date(),
      sendStatus: lastError && pushed === 0 ? "ready" : mocked ? "mocked" : "sent",
      sendError: lastError,
    })
    .where(eq(editions.id, editionId));

  if (kind === "kindle") {
    await db
      .update(users)
      .set({ lastSentOn: localDateKey(new Date(), user.timezone) })
      .where(eq(users.id, userId));
  }

  return { ok: true, mocked, download, kepubDownload };
}
