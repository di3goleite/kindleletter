import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { articles, editionArticles, feedbackEvents, users } from "./db/schema";
import { newId } from "./ids";

export async function applyFeedback(userId: string, editionId: string, articleId: string, vote: "up" | "down") {
  const [article] = await db.select().from(articles).where(eq(articles.id, articleId));
  await db.insert(feedbackEvents).values({
    id: newId(),
    userId,
    editionId,
    articleId,
    url: article?.url,
    vote,
  });
  await db
    .update(editionArticles)
    .set({ feedback: vote })
    .where(and(eq(editionArticles.editionId, editionId), eq(editionArticles.articleId, articleId), eq(editionArticles.userId, userId)));
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || !article) return;
  const delta = vote === "up" ? 0.25 : -0.35;
  const sourceWeights = { ...(user.sourceWeights ?? {}) };
  sourceWeights[article.source] = (sourceWeights[article.source] ?? 0) + delta;
  const topicWeights = { ...(user.topicWeights ?? {}) };
  for (const topic of user.topics ?? []) {
    topicWeights[topic] = (topicWeights[topic] ?? 0) + delta * 0.15;
  }
  await db.update(users).set({ sourceWeights, topicWeights }).where(eq(users.id, userId));
}
