import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import sanitizeHtml from "sanitize-html";
import * as cheerio from "cheerio";
import { safeFetch } from "../ssrf";
import { wordCount } from "./text";

export type ExtractedArticle = {
  title: string;
  byline?: string;
  excerpt?: string;
  html: string;
  text: string;
  imageUrl?: string;
  wordCount: number;
};

const ALLOWED_TAGS = [
  "p", "br", "h1", "h2", "h3", "h4", "blockquote", "ul", "ol", "li",
  "strong", "em", "b", "i", "a", "img", "figure", "figcaption", "pre", "code", "hr",
];

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "title"],
      img: ["src", "alt", "title"],
    },
    allowedSchemes: ["http", "https"],
    transformTags: {
      h1: "h2",
    },
  });
}

export async function extractFromHtml(html: string, url: string): Promise<ExtractedArticle | null> {
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document, { charThreshold: 200 });
  const parsed = reader.parse();
  const $ = cheerio.load(html);
  const ogImage = $('meta[property="og:image"]').attr("content") || $("article img").first().attr("src");
  if (!parsed?.textContent) {
    const fallback = $("article").text() || $("main").text() || $("body").text();
    const text = fallback.replace(/\s+/g, " ").trim();
    if (wordCount(text) < 80) return null;
    return {
      title: $("title").text().trim() || url,
      html: sanitizeArticleHtml(`<p>${text.slice(0, 4000)}</p>`),
      text,
      imageUrl: ogImage,
      wordCount: wordCount(text),
    };
  }
  const text = parsed.textContent.replace(/\s+/g, " ").trim();
  return {
    title: parsed.title || $("title").text().trim() || url,
    byline: parsed.byline || undefined,
    excerpt: parsed.excerpt || undefined,
    html: sanitizeArticleHtml(parsed.content || ""),
    text,
    imageUrl: ogImage,
    wordCount: wordCount(text),
  };
}

export async function extractUrl(url: string): Promise<ExtractedArticle | null> {
  const response = await safeFetch(url, { timeoutMs: 14000 });
  if (!response.ok) return null;
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("html") && !contentType.includes("xml") && contentType !== "") {
    return null;
  }
  const html = await response.text();
  return extractFromHtml(html, url);
}

export async function discoverFeed(siteUrl: string): Promise<{ feedUrl: string; title: string } | null> {
  const response = await safeFetch(siteUrl, { timeoutMs: 12000 });
  if (!response.ok) return null;
  const html = await response.text();
  const $ = cheerio.load(html);
  const href =
    $('link[type="application/rss+xml"]').attr("href") ||
    $('link[type="application/atom+xml"]').attr("href") ||
    $('link[type="application/feed+json"]').attr("href");
  const title = $("title").first().text().trim() || new URL(siteUrl).hostname;
  if (href) {
    return { feedUrl: new URL(href, siteUrl).toString(), title };
  }
  const guesses = ["/feed", "/rss", "/rss.xml", "/atom.xml", "/feed.xml", "/index.xml"];
  for (const guess of guesses) {
    const candidate = new URL(guess, siteUrl).toString();
    try {
      const feedResponse = await safeFetch(candidate, { timeoutMs: 8000 });
      const body = await feedResponse.text();
      if (feedResponse.ok && /<(rss|feed|rdf:RDF)/i.test(body)) {
        return { feedUrl: candidate, title };
      }
    } catch {
      // try the next guess
    }
  }
  return null;
}
