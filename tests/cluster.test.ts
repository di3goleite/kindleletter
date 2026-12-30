import { describe, expect, it } from "vitest";
import { clusterStories } from "../src/lib/pipeline/cluster";
import { embedText } from "../src/lib/pipeline/embed";
import type { Candidate } from "../src/lib/pipeline/types";

function candidate(partial: Partial<Candidate> & { title: string; source: string; text: string }): Candidate {
  return {
    id: partial.id || partial.title,
    url: partial.url || `https://example.com/${partial.title}`,
    title: partial.title,
    source: partial.source,
    publishedAt: new Date(),
    text: partial.text,
    wordCount: partial.text.split(" ").length,
    topics: partial.topics || ["tech"],
    embedding: embedText(`${partial.title} ${partial.text}`),
    fullTextAllowed: false,
  };
}

describe("clusterStories", () => {
  it("groups the same story from different outlets", () => {
    const clusters = clusterStories([
      candidate({
        title: "OpenAI releases a smaller coding model",
        source: "The Verge",
        text: "OpenAI released a smaller coding model that runs faster and costs less for developers.",
      }),
      candidate({
        title: "OpenAI releases smaller coding model for developers",
        source: "TechCrunch",
        text: "OpenAI released a smaller coding model that runs faster and costs less for developers today.",
      }),
      candidate({
        title: "Bahia investe em porto e energia solar",
        source: "G1",
        text: "O governo da Bahia anunciou investimentos em porto, energia solar e logística no Recôncavo.",
      }),
    ]);
    expect(clusters).toHaveLength(2);
    const openai = clusters.find((cluster) => cluster.members.length === 2);
    expect(openai?.representative.outletCount).toBe(2);
  });
});
