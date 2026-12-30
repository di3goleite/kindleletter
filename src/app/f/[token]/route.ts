import { readFeedbackToken } from "@/lib/crypto";
import { applyFeedback } from "@/lib/feedback";
import { ensureRuntimeSecrets } from "@/lib/runtime-secrets";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  await ensureRuntimeSecrets();
  const { token } = await params;
  const parsed = readFeedbackToken(token);
  if (!parsed) return new Response("Invalid link", { status: 400 });
  await applyFeedback(parsed.userId, parsed.editionId, parsed.articleId, parsed.vote);
  const message = parsed.vote === "up" ? "We'll look for more like this." : "We'll show less like this.";
  return new Response(
    `<!doctype html><html><body style="font-family:Georgia,serif;padding:2rem;background:#f4efe4"><h1>Kindle Letter</h1><p>${message}</p></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
