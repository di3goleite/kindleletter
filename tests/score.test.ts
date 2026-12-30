import { describe, expect, it } from "vitest";
import { embedText } from "../src/lib/pipeline/embed";
import { applyCaps, mmrSelect, scoreCandidate } from "../src/lib/pipeline/score";
import type { Candidate, InterestProfile } from "../src/lib/pipeline/types";

const profile: InterestProfile = {
  topics: ["ai", "tech"],
  freeText: "coding models",
  topicWeights: {},
  sourceWeights: {},
  blockedSources: [],
  language: "en",
};

function item(id: string, title: string, source: string, topics: string[], hoursAgo = 2): Candidate {
  const text = `${title}. This piece explains the details for readers who follow ${topics.join(" ")}.`;
  return {
    id,
    url: `https://example.com/${id}`,
    title,
    source,
    publishedAt: new Date(Date.now() - hoursAgo * 36e5),
    text,
    wordCount: 400,
    topics,
    embedding: embedText(`${title} ${text}`),
    fullTextAllowed: false,
  };
}

describe("scoring", () => {
  it("ranks a matching AI story above an unrelated sports story", () => {
    const now = new Date();
    const ai = scoreCandidate(item("1", "New coding model for AI engineers", "Simon Willison", ["ai"]), profile, now);
    const sports = scoreCandidate(item("2", "Local football club wins derby", "ge", ["sports"]), profile, now);
    expect(ai.score).toBeGreaterThan(sports.score);
  });

  it("applies per-source caps and MMR diversity", () => {
    const now = new Date();
    const scored = [
      scoreCandidate(item("1", "AI model one", "Verge", ["ai"]), profile, now),
      scoreCandidate(item("2", "AI model two", "Verge", ["ai"]), profile, now),
      scoreCandidate(item("3", "AI model three", "Verge", ["ai"]), profile, now),
      scoreCandidate(item("4", "Startup funding round", "TechCrunch", ["startups"]), profile, now),
    ];
    const capped = applyCaps(scored, 3, 2);
    expect(capped.filter((entry) => entry.source === "Verge")).toHaveLength(2);
    const picked = mmrSelect(capped, 3);
    expect(picked).toHaveLength(3);
  });
});
