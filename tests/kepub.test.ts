import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { buildEpub } from "../src/lib/epub/build";
import { epubToKepub, injectKoboSpans } from "../src/lib/kepub";

const sample = {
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
      html: "<p>This is the first sentence. This is the second sentence.</p>",
      text: "This is the first sentence. This is the second sentence.",
      summary: "A short summary of the story.",
      takeaways: ["One", "Two", "Three"],
      minutes: 4,
      fullText: true,
      moreUrl: "https://kindleletter.com/f/up",
      lessUrl: "https://kindleletter.com/f/down",
    },
  ],
};

describe("KEPUB conversion", () => {
  it("wraps sentences in koboSpan markers", () => {
    const html = injectKoboSpans(`<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>T</title></head>
<body><p>Hello world. Next sentence.</p></body></html>`);
    expect(html).toContain('class="koboSpan"');
    expect(html).toContain('id="kobo.1.1"');
    expect(html).toContain("Hello world.");
  });

  it("returns a valid zip EPUB container with koboSpan content", async () => {
    const epub = await buildEpub(sample);
    const kepub = await epubToKepub(epub);
    expect(kepub.subarray(0, 2).toString()).toBe("PK");
    const zip = await JSZip.loadAsync(kepub);
    expect(await zip.file("mimetype")?.async("string")).toBe("application/epub+zip");
    const article = await zip.file("OEBPS/article-01.xhtml")?.async("string");
    expect(article).toContain("koboSpan");
    expect(article).toContain("kobo.");
    const css = await zip.file("OEBPS/styles.css")?.async("string");
    expect(css).toContain("koboSpan");
  });
});
