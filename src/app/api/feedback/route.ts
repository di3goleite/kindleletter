import { getCurrentUser } from "@/lib/auth";
import { applyFeedback } from "@/lib/feedback";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json()) as { editionId?: string; articleId?: string; vote?: "up" | "down" };
  if (!body.editionId || !body.articleId || (body.vote !== "up" && body.vote !== "down")) {
    return Response.json({ error: "Invalid feedback" }, { status: 400 });
  }
  await applyFeedback(user.id, body.editionId, body.articleId, body.vote);
  return Response.json({ ok: true });
}
