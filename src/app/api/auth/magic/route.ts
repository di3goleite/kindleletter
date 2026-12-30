import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { magicLinks, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { randomToken, sha256 } from "@/lib/crypto";
import { newId } from "@/lib/ids";
import { newOpdsToken } from "@/lib/opds-token";
import { ensureRuntimeSecrets } from "@/lib/runtime-secrets";

export async function POST(request: Request) {
  await ensureRuntimeSecrets();
  const body = (await request.json()) as { email?: string; timezone?: string; locale?: string };
  const email = body.email?.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return Response.json({ error: "Valid email required" }, { status: 400 });
  }

  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (!existing) {
    await db.insert(users).values({
      id: newId(),
      email,
      timezone: body.timezone || "America/Bahia",
      locale: body.locale === "pt-BR" ? "pt-BR" : "en",
      language: body.locale === "pt-BR" ? "pt" : "en",
      opdsToken: newOpdsToken(),
    });
  }

  const token = randomToken();
  await db.insert(magicLinks).values({
    id: newId(),
    email,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 1000 * 60 * 30),
  });
  const link = `${env.appUrl}/auth/verify?token=${token}`;
  await sendEmail({
    to: email,
    subject: "Your Kindle Letter sign-in link",
    text: `Open this link to sign in:\n${link}\n\nIt expires in 30 minutes.`,
  });

  return Response.json({ ok: true });
}
