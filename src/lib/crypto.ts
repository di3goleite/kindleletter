import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function signPayload(payload: string): string {
  if (!env.authSecret) {
    throw new Error("AUTH_SECRET is not set");
  }
  return createHmac("sha256", env.authSecret).update(payload).digest("base64url");
}

export function verifySignature(payload: string, signature: string): boolean {
  const expected = signPayload(payload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function signFeedback(input: {
  userId: string;
  editionId: string;
  articleId: string;
  vote: "up" | "down";
}): string {
  const payload = `${input.userId}.${input.editionId}.${input.articleId}.${input.vote}`;
  return `${Buffer.from(payload).toString("base64url")}.${signPayload(payload)}`;
}

export function readFeedbackToken(token: string): {
  userId: string;
  editionId: string;
  articleId: string;
  vote: "up" | "down";
} | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  let payload: string;
  try {
    payload = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!verifySignature(payload, signature)) return null;
  const [userId, editionId, articleId, vote] = payload.split(".");
  if (!userId || !editionId || !articleId || (vote !== "up" && vote !== "down")) return null;
  return { userId, editionId, articleId, vote };
}
