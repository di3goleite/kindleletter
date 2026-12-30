import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { buildEpub } from "../src/lib/epub/build";

describe("EPUB builder", () => {
  it("builds a Kindle-friendly EPUB with nav, ncx, and a unique title", async () => {
    const bytes = await buildEpub({
      title: "Kindle Letter - 30 Dec 2026",
      editionName: "Morning edition",
      editionNumber: 3,
      dateLabel: "30 Dec 2026",
      language: "en",
      articles: [
        {
          id: "a1",
          title: "A calm morning story",
          source: "Example",
          url: "https://example.com/story",
          section: "tech",
          why: "It changes how you read the rest of the week.",
          html: "<p>This is the body of the story, written in plain paragraphs for e-ink.</p>",
          text: "This is the body of the story, written in plain paragraphs for e-ink.",
          summary: "A short summary of the story.",
          takeaways: ["One", "Two", "Three"],
          minutes: 4,
          fullText: true,
          moreUrl: "https://kindleletter.com/f/up",
          lessUrl: "https://kindleletter.com/f/down",
        },
      ],
    });

    expect(bytes.subarray(0, 2).toString()).toBe("PK");
    const zip = await JSZip.loadAsync(bytes);
    const names = Object.keys(zip.files);
    expect(names[0] === "mimetype" || names.includes("mimetype")).toBe(true);
    expect(await zip.file("mimetype")?.async("string")).toBe("application/epub+zip");
    expect(zip.file("OEBPS/nav.xhtml")).toBeTruthy();
    expect(zip.file("OEBPS/toc.ncx")).toBeTruthy();
    expect(zip.file("OEBPS/cover.xhtml")).toBeTruthy();
    const opf = await zip.file("OEBPS/content.opf")?.async("string");
    expect(opf).toContain("Kindle Letter - 30 Dec 2026");
    const cover = await zip.file("OEBPS/cover.xhtml")?.async("string");
    expect(cover).toContain("No. 3");
    expect(cover).toContain("~4 min");
    expect(cover).toContain("section-label");
    const article = await zip.file("OEBPS/article-01.xhtml")?.async("string");
    expect(article).toContain("More like this");
    expect(article).toContain("Three takeaways");
    expect(bytes.length).toBeLessThan(50 * 1024 * 1024);
  });
});
