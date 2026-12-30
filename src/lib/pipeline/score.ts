import { cosine, embedText } from "./embed";
import { longformBoost } from "./quality";
import { tokenize } from "./text";
import type { Candidate, InterestProfile, ScoredCandidate } from "./types";

const ESSAY_HINTS = ["essay", "longread", "guide", "deep dive", "ensaio"];

export function freshnessScore(candidate: Candidate, now: Date): number {
  if (candidate.saved || candidate.pinned) return 1;
  if (!candidate.publishedAt) return 0.55;
  const ageHours = Math.max(0, (now.getTime() - candidate.publishedAt.getTime()) / 36e5);
  const essay = ESSAY_HINTS.some((hint) => candidate.title.toLowerCase().includes(hint)) || candidate.wordCount > 1800;
  const halfLife = essay ? 72 : 28;
  return Math.exp(-ageHours / halfLife);
}

export function relevanceScore(candidate: Candidate, profile: InterestProfile): number {
  const profileText = [...profile.topics, profile.freeText].join(" ");
  const profileVec = embedText(profileText || "news");
  const semantic = cosine(candidate.embedding, profileVec);
  const topicHits = candidate.topics.filter((topic) =>
    profile.topics.some((wanted) => topic.toLowerCase().includes(wanted.toLowerCase()) || wanted.toLowerCase().includes(topic.toLowerCase())),
  ).length;
  const topicBoost = Math.min(0.35, topicHits * 0.12);
  const weight = candidate.topics.reduce((sum, topic) => sum + (profile.topicWeights[topic] ?? 0), 0);
  const sourceWeight = profile.sourceWeights[candidate.source] ?? 0;
  const textHit = profile.freeText
    ? tokenize(profile.freeText).filter((token) => candidate.title.toLowerCase().includes(token) || candidate.text.toLowerCase().includes(token)).length * 0.04
    : 0;
  return clamp(0.15 + semantic + topicBoost + weight * 0.08 + sourceWeight * 0.1 + textHit, 0, 1.6);
}

export function importanceScore(candidate: Candidate): number {
  const outlets = Math.log2(1 + (candidate.outletCount ?? 1));
  const hn = candidate.hnScore ? Math.log10(1 + candidate.hnScore) / 2.1 : 0;
  const comments = candidate.hnComments ? Math.log10(1 + candidate.hnComments) / 3.4 : 0;
  const saved = candidate.saved ? 0.8 : 0;
  return 0.55 + outlets * 0.35 + hn + comments + saved + longformBoost(candidate);
}

export function scoreCandidate(candidate: Candidate, profile: InterestProfile, now: Date): ScoredCandidate {
  const relevance = relevanceScore(candidate, profile);
  const importance = importanceScore(candidate);
  const freshness = freshnessScore(candidate, now);
  return {
    ...candidate,
    relevance,
    importance,
    freshness,
    score: relevance * importance * freshness,
  };
}

export function mmrSelect(
  scored: ScoredCandidate[],
  limit: number,
  lambda = 0.72,
): ScoredCandidate[] {
  const remaining = [...scored].sort((a, b) => b.score - a.score);
  const selected: ScoredCandidate[] = [];
  while (remaining.length && selected.length < limit) {
    let bestIndex = 0;
    let bestValue = -Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i];
      const diversity = selected.length
        ? Math.max(...selected.map((item) => cosine(item.embedding, candidate.embedding)))
        : 0;
      const value = lambda * candidate.score - (1 - lambda) * diversity;
      if (value > bestValue) {
        bestValue = value;
        bestIndex = i;
      }
    }
    selected.push(remaining.splice(bestIndex, 1)[0]);
  }
  return selected;
}

export function applyCaps(
  scored: ScoredCandidate[],
  perTopic = 3,
  perSource = 2,
): ScoredCandidate[] {
  const topicCount = new Map<string, number>();
  const sourceCount = new Map<string, number>();
  const kept: ScoredCandidate[] = [];
  for (const item of [...scored].sort((a, b) => b.score - a.score)) {
    const topic = item.topics[0] ?? "general";
    if ((topicCount.get(topic) ?? 0) >= perTopic) continue;
    if ((sourceCount.get(item.source) ?? 0) >= perSource) continue;
    kept.push(item);
    topicCount.set(topic, (topicCount.get(topic) ?? 0) + 1);
    sourceCount.set(item.source, (sourceCount.get(item.source) ?? 0) + 1);
  }
  return kept;
}

export function addExploration(
  selected: ScoredCandidate[],
  pool: ScoredCandidate[],
  slots: number,
): ScoredCandidate[] {
  const chosen = new Set(selected.map((item) => item.id));
  const extras = pool
    .filter((item) => !chosen.has(item.id))
    .sort((a, b) => b.freshness - a.freshness || b.importance - a.importance)
    .slice(0, slots);
  return [...selected, ...extras];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
