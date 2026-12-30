import { eq } from "drizzle-orm";
import { db } from "./db";
import { deliveries, editions, users } from "./db/schema";
import { env } from "./env";
import { sendEmail } from "./email";
import { senderAddress } from "./kindle";
import { readEpub } from "./storage";
import { newId } from "./ids";
import { localDateKey } from "./schedule";

export async function deliverEdition(userId: string, editionId: string, kind: "kindle" | "test" = "kindle") {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  const [edition] = await db.select().from(editions).where(eq(editions.id, editionId));
  if (!user || !edition || !edition.epubKey) throw new Error("Edition not ready");
  if (!user.kindleEmail) throw new Error("Kindle address missing");

  const from = senderAddress(user.id, env.sendDomain);
  const bytes = await readEpub(edition.epubKey);
  const download = `${env.appUrl}/api/editions/${edition.id}/download`;
  const subject = edition.title;
  const text = [
    user.locale === "pt-BR"
      ? `Sua edição chegou. Se o Kindle não receber, baixe aqui: ${download}`
      : `Your edition is ready. If the Kindle does not receive it, download it here: ${download}`,
    "",
    "Kindle Letter is not affiliated with Amazon. Kindle is a trademark of Amazon.",
  ].join("\n");

  try {
    const result = await sendEmail({
      to: user.kindleEmail,
      from: `Kindle Letter <${from}>`,
      subject,
      text,
      attachments: [
        {
          filename: `${edition.title.replace(/[^\w.-]+/g, "-")}.epub`,
          content: bytes,
          contentType: "application/epub+zip",
        },
      ],
    });
    await db.insert(deliveries).values({
      id: newId(),
      userId,
      editionId,
      toAddress: user.kindleEmail,
      fromAddress: from,
      status: env.emailMode === "console" ? "mocked" : "sent",
      providerId: result.id,
    });
    await db
      .update(editions)
      .set({
        sentAt: new Date(),
        sendStatus: env.emailMode === "console" ? "mocked" : "sent",
        sendError: null,
      })
      .where(eq(editions.id, editionId));
    if (kind === "kindle") {
      await db
        .update(users)
        .set({ lastSentOn: localDateKey(new Date(), user.timezone) })
        .where(eq(users.id, userId));
    }
    return { ok: true, mocked: env.emailMode === "console", download };
  } catch (error) {
    const message = error instanceof Error ? error.message : "send failed";
    await db.insert(deliveries).values({
      id: newId(),
      userId,
      editionId,
      toAddress: user.kindleEmail,
      fromAddress: from,
      status: "failed",
      error: message,
    });
    await db.update(editions).set({ sendStatus: "failed", sendError: message }).where(eq(editions.id, editionId));
    throw error;
  }
}
