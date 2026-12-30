import { describe, expect, it } from "vitest";
import { capByReadingBudget, totalMinutes } from "../src/lib/pipeline/budget";
import { embedText } from "../src/lib/pipeline/embed";
import type { ScoredCandidate } from "../src/lib/pipeline/types";

function scored(id: string, words: number): ScoredCandidate {
  return {
    id,
    url: `https://example.com/${id}`,
    title: id,
    source: "Example",
    publishedAt: new Date(),
    text: "word ".repeat(words),
    wordCount: words,
    topics: ["tech"],
    embedding: embedText(id),
    fullTextAllowed: true,
    relevance: 1,
    importance: 1,
    freshness: 1,
    score: 1,
  };
}

describe("reading budget", () => {
  it("keeps a 15 minute paper short", () => {
    const picks = capByReadingBudget(
      [scored("a", 900), scored("b", 900), scored("c", 900), scored("d", 900), scored("e", 900), scored("f", 900)],
      15,
    );
    expect(picks.length).toBeLessThanOrEqual(5);
    expect(picks.length).toBeGreaterThanOrEqual(3);
    expect(totalMinutes(picks)).toBeLessThanOrEqual(22);
  });

  it("allows more pieces for a 45 minute budget", () => {
    const picks = capByReadingBudget(
      Array.from({ length: 12 }, (_, index) => scored(String(index), 500)),
      45,
    );
    expect(picks.length).toBeLessThanOrEqual(8);
    expect(picks.length).toBeGreaterThan(4);
  });
});
