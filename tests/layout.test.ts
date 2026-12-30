import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { buildEpub } from "../src/lib/epub/build";
import { EPUB_CSS, EPUB_CSS_POCKET, epubCss, imageSize } from "../src/lib/epub/css";
import { epubToKepub } from "../src/lib/kepub";

const edition = {
  title: "Kindle Letter - 30 Dec 2026",
  editionName: "Morning edition",
  editionNumber: 1,
  dateLabel: "30 Dec 2026",
  language: "en",
  articles: [
    {
      id: "a1",
      title: "Pocket story",
      source: "Example",
      url: "https://example.com/story",
      section: "tech",
      why: "Fits a small screen.",
      html: "<p>Short body for a pocket reader.</p>",
      text: "Short body for a pocket reader.",
      summary: "Summary.",
      takeaways: ["One", "Two", "Three"],
      minutes: 3,
      fullText: true,
      moreUrl: "https://kindleletter.com/f/up",
      lessUrl: "https://kindleletter.com/f/down",
    },
  ],
};

describe("layout presets", () => {
  it("uses tighter CSS and smaller images for the pocket preset", () => {
    expect(epubCss("standard")).toBe(EPUB_CSS);
    expect(epubCss("pocket")).toBe(EPUB_CSS_POCKET);
    expect(EPUB_CSS_POCKET).toContain("margin: 0 0.12em");
    expect(EPUB_CSS_POCKET).toContain("font-size: 1.52em");
    expect(imageSize("pocket").width).toBeLessThan(imageSize("standard").width);
    expect(imageSize("pocket").qr).toBeLessThan(imageSize("standard").qr);
  });

  it("writes Standard and Pocket EPUBs, and KEPUB from both", async () => {
    const standard = await buildEpub(edition, { layout: "standard" });
    const pocket = await buildEpub(edition, { layout: "pocket" });
    const standardZip = await JSZip.loadAsync(standard);
    const pocketZip = await JSZip.loadAsync(pocket);
    expect(await standardZip.file("OEBPS/styles.css")?.async("string")).toContain("margin: 0 0.35em");
    expect(await pocketZip.file("OEBPS/styles.css")?.async("string")).toContain("margin: 0 0.12em");
    const kepub = await epubToKepub(pocket);
    const kepubZip = await JSZip.loadAsync(kepub);
    expect(await kepubZip.file("OEBPS/article-01.xhtml")?.async("string")).toContain("koboSpan");
  });
});
