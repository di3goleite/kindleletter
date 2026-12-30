import { describe, expect, it } from "vitest";
import { landingCopy, storiesFor, totalMinutes } from "../src/lib/landing";

describe("landing demo paper", () => {
  it("keeps a 15 minute paper shorter than a 45 minute paper", () => {
    const short = storiesFor("ai", "en", 15);
    const long = storiesFor("ai", "en", 45);
    expect(short.length).toBeLessThan(long.length);
    expect(short.length).toBeGreaterThanOrEqual(5);
    expect(totalMinutes(short)).toBeLessThanOrEqual(15);
    expect(totalMinutes(short)).toBeLessThan(totalMinutes(long));
  });

  it("does not mix languages unless Both is selected", () => {
    const portuguese = storiesFor("brazil", "pt", 30);
    expect(portuguese.every((story) => story.lang === "pt")).toBe(true);
    const mixed = storiesFor("brazil", "both", 45);
    expect(mixed.some((story) => story.lang === "en")).toBe(true);
  });

  it("changes the paper when a source is turned off", () => {
    const all = storiesFor("ai", "en", 30);
    const withoutSimon = storiesFor("ai", "en", 30, ["Hacker News", "Substack", "Stratechery", "Brazil Journal", "Your newsletters"]);
    expect(withoutSimon.every((story) => story.source !== "Simon Willison")).toBe(true);
    expect(withoutSimon.map((story) => story.id).join()).not.toBe(all.map((story) => story.id).join());
  });

  it("names Kindle, Kobo, and Xteink in both languages", () => {
    for (const locale of ["en", "pt-BR"] as const) {
      const copy = landingCopy[locale];
      expect(copy.worksOn).toMatch(/Kindle/);
      expect(copy.worksOn).toMatch(/Kobo/);
      expect(copy.worksOn).toMatch(/Xteink/);
      expect(copy.kindleBadge).toBe("Send to Kindle");
      expect(copy.koboBadge).toBe("Google Drive / KEPUB");
      expect(copy.xteinkBadge).toBe("CrossPoint OPDS");
      expect(copy.deviceLabel.length).toBeGreaterThan(0);
    }
  });
});
