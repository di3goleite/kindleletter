import { describe, expect, it } from "vitest";
import { storiesFor, totalMinutes } from "../src/lib/landing";

describe("landing demo paper", () => {
  it("keeps a 15 minute paper shorter than a 45 minute paper", () => {
    const short = storiesFor("ai", "en", 15);
    const long = storiesFor("ai", "en", 45);
    expect(short.length).toBeLessThan(long.length);
    expect(totalMinutes(short)).toBeLessThanOrEqual(15);
  });

  it("does not mix languages unless Both is selected", () => {
    const portuguese = storiesFor("brazil", "pt", 30);
    expect(portuguese.every((story) => story.lang === "pt")).toBe(true);
    const mixed = storiesFor("brazil", "both", 45);
    expect(mixed.some((story) => story.lang === "en")).toBe(true);
  });
});
