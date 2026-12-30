import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db";
import {
  articles,
  editionArticles,
  editions,
  savedItems,
  sentUrls,
  sources,
  users,
  type User,
} from "../db/schema";
import { feedsForTopics } from "../catalog";
import { env } from "../env";
import { newId } from "../ids";
import { signFeedback } from "../crypto";
import { editionTitle, formatEditionDate, localDateKey } from "../schedule";
import { weatherLine } from "../weather";
import { saveEpub, epubKey } from "../storage";
import { llmPick, summarizeArticle } from "../llm";
import { fetchFeed, fetchHackerNews, hydrateCandidate, isFresh, searchHn } from "./collect";
import { clusterStories } from "./cluster";
import { filterCandidates, languageAllowed } from "./quality";
import { addExploration, applyCaps, mmrSelect, scoreCandidate } from "./score";
import { capByReadingBudget } from "./budget";
import { cosine, embedText } from "./embed";
import type { Candidate, InterestProfile, ScoredCandidate } from "./types";
import { buildEpub, type EpubArticle } from "../epub/build";
import { extractUrl } from "./extract";
import { isLayoutPreset } from "../devices";

function profileFor(user: User): InterestProfile {
  return {
    topics: user.topics ?? [],
    freeText: user.freeText ?? "",
    topicWeights: user.topicWeights ?? {},
    sourceWeights: user.sourceWeights ?? {},
    blockedSources: [],
    language: (user.language as InterestProfile["language"]) || "both",
  };
}

export async function collectForUser(user: User, now = new Date()): Promise<Candidate[]> {
  const userSources = await db.select().from(sources).where(eq(sources.userId, user.id));
  const blocked = new Set(userSources.filter((source) => source.blocked).map((source) => source.title));
  const sent = await db.select().from(sentUrls).where(eq(sentUrls.userId, user.id));
  const sentSet = new Set(sent.map((row) => row.url));
  const saved = await db
    .select()
    .from(savedItems)
    .where(and(eq(savedItems.userId, user.id), isNull(savedItems.consumedEditionId)));

  const catalog = feedsForTopics(user.topics ?? [], (user.language as "en" | "pt" | "both") || "both");
  const feedJobs = [
    ...catalog.map((feed) => ({
      feedUrl: feed.url,
      title: feed.title,
      topics: feed.topics,
      fullTextAllowed: false,
    })),
    ...userSources
      .filter((source) => source.enabled && !source.blocked && source.feedUrl)
      .map((source) => ({
        feedUrl: source.feedUrl as string,
        title: source.title,
        topics: user.topics ?? [],
        fullTextAllowed: true,
      })),
  ];

  const items = [];
  for (const job of feedJobs.slice(0, 18)) {
    try {
      const fetched = await fetchFeed(job.feedUrl, job.title, job.topics, job.fullTextAllowed);
      items.push(...fetched.slice(0, 8));
    } catch {
      // skip a broken feed
    }
  }

  if ((user.topics ?? []).some((topic) => ["tech", "ai", "startups"].includes(topic)) || (user.topics ?? []).length === 0) {
    try {
      items.push(...(await fetchHackerNews(20)));
    } catch {
      // HN optional
    }
    if (user.freeText) {
      try {
        items.push(...(await searchHn(user.freeText)));
      } catch {
        // ignore
      }
    }
  }

  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.url) || sentSet.has(item.url) || blocked.has(item.source)) continue;
    if (!isFresh(item, now)) continue;
    seen.add(item.url);
    const hydrated = await hydrateCandidate(item, true);
    if (!hydrated) continue;
    if (!languageAllowed(hydrated, (user.language as "en" | "pt" | "both") || "both")) continue;
    candidates.push(hydrated);
    if (candidates.length >= 60) break;
  }

  for (const savedItem of saved) {
    if (seen.has(savedItem.url)) continue;
    try {
      const extracted = await extractUrl(savedItem.url);
      if (!extracted) continue;
      candidates.unshift({
        id: savedItem.id,
        url: savedItem.url,
        title: extracted.title || savedItem.title || savedItem.url,
        source: new URL(savedItem.url).hostname,
        author: extracted.byline,
        publishedAt: now,
        text: extracted.text,
        html: extracted.html,
        imageUrl: extracted.imageUrl,
        wordCount: extracted.wordCount,
        topics: user.topics ?? [],
        embedding: embedText(extracted.text),
        saved: true,
        fullTextAllowed: true,
      });
    } catch {
      // skip unsaved extract failures
    }
  }

  return filterCandidates(candidates, (user.language as "en" | "pt" | "both") || "both");
}

export async function rankCandidates(candidates: Candidate[], user: User, now = new Date()): Promise<ScoredCandidate[]> {
  const profile = profileFor(user);
  const filtered = filterCandidates(candidates, profile.language);
  const clusters = clusterStories(filtered);
  const representatives = clusters.map((cluster) => cluster.representative);
  const scored = representatives
    .map((candidate) => scoreCandidate(candidate, profile, now))
    .sort((a, b) => b.score - a.score);
  const capped = applyCaps(scored, 2, 2);
  const diverse = mmrSelect(capped, 30);
  return applyCaps(addExploration(diverse, scored, 2), 2, 2).slice(0, 32);
}

export function dropNearDuplicates<T extends { embedding: number[] }>(items: T[], threshold = 0.8): T[] {
  const kept: T[] = [];
  for (const item of items) {
    if (kept.some((existing) => cosine(existing.embedding, item.embedding) >= threshold)) continue;
    kept.push(item);
  }
  return kept;
}

export async function buildEditionForUser(userId: string, options?: { test?: boolean; now?: Date }) {
  const now = options?.now ?? new Date();
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || user.deletedAt) throw new Error("User not found");

  const collected = await collectForUser(user, now);
  const ranked = await rankCandidates(collected, user, now);
  const llm = await llmPick(ranked, user.readingMinutes, user.language);
  let ordered = ranked;
  if (llm?.length) {
    const byId = new Map(ranked.map((item) => [item.id, item]));
    const picked: ScoredCandidate[] = [];
    for (const pick of llm) {
      const item = byId.get(pick.id);
      if (item) picked.push({ ...item, why: pick.why });
    }
    ordered = picked;
    if (ordered.length < 3) ordered = ranked;
  }

  const picks = capByReadingBudget(dropNearDuplicates(ordered), options?.test ? 15 : user.readingMinutes);
  if (picks.length === 0) {
    throw new Error("No stories available for this edition");
  }

  const editionId = newId();
  const editionNumber = (user.editionCount ?? 0) + 1;
  const dateKey = localDateKey(now, user.timezone);
  const title = editionTitle(now, user.timezone);
  const lang = user.language === "pt" ? "pt" : user.locale === "pt-BR" && user.language !== "en" ? "pt" : "en";
  const weather = await weatherLine(user.timezone, lang);

  const epubArticles: EpubArticle[] = [];
  for (const [index, pick] of picks.entries()) {
    const summary = await summarizeArticle(pick.title, pick.text, lang);
    const why = pick.why || summary.why || `${pick.source} is covering a story that matches your paper.`;
    const articleId = newId();
    await db
      .insert(articles)
      .values({
        id: articleId,
        url: pick.url,
        title: pick.title,
        source: pick.source,
        author: pick.author,
        publishedAt: pick.publishedAt,
        html: pick.html,
        text: pick.text,
        summary: summary.summary,
        takeaways: summary.takeaways,
        why,
        imageUrl: pick.imageUrl,
        wordCount: pick.wordCount,
        language: pick.language,
        embedding: pick.embedding,
      })
      .onConflictDoUpdate({
        target: articles.url,
        set: {
          title: pick.title,
          summary: summary.summary,
          takeaways: summary.takeaways,
          why,
          html: pick.html,
          text: pick.text,
        },
      });

    const stored = await db.select().from(articles).where(eq(articles.url, pick.url));
    const persistedId = stored[0]?.id ?? articleId;
    const section = pick.topics[0] || (lang === "pt" ? "Geral" : "General");
    await db.insert(editionArticles).values({
      id: newId(),
      editionId,
      userId: user.id,
      articleId: persistedId,
      position: index,
      section,
      why,
      fullText: pick.fullTextAllowed,
    });

    epubArticles.push({
      id: persistedId,
      title: pick.title,
      source: pick.source,
      author: pick.author,
      publishedAt: pick.publishedAt,
      url: pick.url,
      section,
      why,
      html: pick.html || `<p>${pick.text}</p>`,
      text: pick.text,
      summary: summary.summary,
      takeaways: summary.takeaways,
      imageUrl: pick.imageUrl,
      minutes: pick.minutes,
      fullText: pick.fullTextAllowed,
      moreUrl: `${env.appUrl}/f/${signFeedback({ userId: user.id, editionId, articleId: persistedId, vote: "up" })}`,
      lessUrl: `${env.appUrl}/f/${signFeedback({ userId: user.id, editionId, articleId: persistedId, vote: "down" })}`,
    });
  }

  const layout = isLayoutPreset(user.layoutPreset) ? user.layoutPreset : "standard";
  const bytes = await buildEpub({
    title,
    editionName: lang === "pt" ? "Edição da manhã" : "Morning edition",
    editionNumber,
    dateLabel: formatEditionDate(now, lang === "pt" ? "pt-BR" : "en-GB", user.timezone),
    language: lang,
    weather,
    readerName: user.name ?? undefined,
    articles: epubArticles,
  }, { layout });

  const key = epubKey(user.id, editionId);
  await saveEpub(key, bytes);
  const escape = (value: string) =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const previewHtml = epubArticles
    .map(
      (article) =>
        `<article><p class="kicker">${escape(article.section)}</p><h2>${escape(article.title)}</h2><p>${escape(article.why)}</p><p>${escape(article.summary.slice(0, 280))}</p></article>`,
    )
    .join("");

  await db.insert(editions).values({
    id: editionId,
    userId: user.id,
    editionNumber,
    dateKey,
    title,
    status: "ready",
    epubKey: key,
    layoutPreset: layout,
    readingMinutes: picks.reduce((sum, pick) => sum + pick.minutes, 0),
    previewHtml,
    sendStatus: "pending",
  });

  await db
    .update(users)
    .set({ editionCount: editionNumber })
    .where(eq(users.id, user.id));

  for (const pick of picks) {
    await db
      .insert(sentUrls)
      .values({ id: newId(), userId: user.id, url: pick.url })
      .onConflictDoNothing();
    if (pick.saved) {
      await db.update(savedItems).set({ consumedEditionId: editionId }).where(eq(savedItems.id, pick.id));
    }
  }

  return { editionId, title, bytes, articles: epubArticles };
}
