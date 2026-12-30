import { describe, expect, it } from "vitest";
import { embedText } from "../src/lib/pipeline/embed";
import { filterCandidates, isLowSignal, languageAllowed } from "../src/lib/pipeline/quality";
import type { Candidate } from "../src/lib/pipeline/types";

function candidate(partial: Partial<Candidate> & { title: string; text: string }): Candidate {
  return {
    id: partial.id || partial.title,
    url: partial.url || "https://example.com/story",
    title: partial.title,
    source: partial.source || "Example",
    publishedAt: new Date(),
    text: partial.text,
    wordCount: partial.wordCount ?? partial.text.split(/\s+/).length,
    language: partial.language,
    topics: partial.topics || ["tech"],
    embedding: embedText(partial.text),
    fullTextAllowed: false,
    hnScore: partial.hnScore,
  };
}

describe("curation quality", () => {
  it("drops deals, coupons, and thin promo posts", () => {
    expect(
      isLowSignal(
        candidate({
          title: "Garmin Venu 3 sai 43% mais barato em até 10x sem juros",
          text: "Oferta relâmpago do smartwatch com desconto.",
          wordCount: 220,
        }),
      ),
    ).toBe(true);
  });

  it("drops Ask HN from the morning paper", () => {
    expect(
      isLowSignal(
        candidate({
          title: "Ask HN: Best short books?",
          text: "Readers suggested a long list of dense technical books and explained why each one still holds up.",
          wordCount: 320,
        }),
      ),
    ).toBe(true);
  });

  it("keeps a long essay", () => {
    const text = Array.from({ length: 420 }, () => "engineering").join(" ");
    expect(
      isLowSignal(
        candidate({
          title: "What I learned shipping inference on a laptop",
          text,
          wordCount: 420,
        }),
      ),
    ).toBe(false);
  });

  it("does not mix Portuguese into an English paper", () => {
    const pt = candidate({
      title: "Lula liga para presidente de Cuba após ataque",
      text: "O presidente Luiz Inácio Lula da Silva telefonou nesta terça-feira para o presidente de Cuba.",
      language: "pt",
    });
    const en = candidate({
      title: "A new model for local inference",
      text: "The researchers released a smaller model that runs on a laptop and explains the tradeoffs for developers.",
      language: "en",
      wordCount: 420,
    });
    expect(languageAllowed(pt, "en")).toBe(false);
    expect(languageAllowed(en, "en")).toBe(true);
    expect(filterCandidates([pt, en], "en")).toHaveLength(1);
  });
});
