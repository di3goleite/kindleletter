import Parser from "rss-parser";
import { safeFetch } from "../ssrf";
import { embedText } from "./embed";
import { detectLanguage, wordCount } from "./text";
import type { Candidate } from "./types";
import { extractUrl } from "./extract";
import { newId } from "../ids";

const parser = new Parser({
  timeout: 12000,
  headers: { "user-agent": "KindleLetter/1.0 (+https://kindleletter.com)" },
});

export type FeedItem = {
  title: string;
  url: string;
  source: string;
  author?: string;
  publishedAt: Date | null;
  summary?: string;
  topics: string[];
  fullTextAllowed: boolean;
};

export async function fetchFeed(feedUrl: string, source: string, topics: string[], fullTextAllowed: boolean): Promise<FeedItem[]> {
  const response = await safeFetch(feedUrl, { timeoutMs: 12000 });
  if (!response.ok) return [];
  const xml = await response.text();
  const feed = await parser.parseString(xml);
  const items: FeedItem[] = [];
  for (const item of feed.items ?? []) {
    const url = item.link || item.guid || "";
    if (!url.startsWith("http")) continue;
    items.push({
      title: (item.title || "Untitled").trim(),
      url,
      source: source || feed.title || new URL(feedUrl).hostname,
      author: item.creator || item.author,
      publishedAt: item.isoDate ? new Date(item.isoDate) : item.pubDate ? new Date(item.pubDate) : null,
      summary: item.contentSnippet || item.content || item.summary,
      topics,
      fullTextAllowed,
    });
  }
  return items;
}

export async function fetchHackerNews(limit = 30): Promise<FeedItem[]> {
  const idsResponse = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json");
  if (!idsResponse.ok) return [];
  const ids = ((await idsResponse.json()) as number[]).slice(0, limit);
  const items: FeedItem[] = [];
  for (const id of ids) {
    const itemResponse = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
    if (!itemResponse.ok) continue;
    const item = (await itemResponse.json()) as {
      title?: string;
      url?: string;
      by?: string;
      time?: number;
      score?: number;
      type?: string;
    };
    if (item.type !== "story" || !item.title) continue;
    items.push({
      title: item.title,
      url: item.url || `https://news.ycombinator.com/item?id=${id}`,
      source: "Hacker News",
      author: item.by,
      publishedAt: item.time ? new Date(item.time * 1000) : null,
      summary: item.title,
      topics: ["tech", "startups"],
      fullTextAllowed: false,
    });
  }
  return items;
}

export async function searchHn(query: string): Promise<FeedItem[]> {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=20`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const data = (await response.json()) as {
    hits: { title: string; url?: string; author?: string; created_at?: string; objectID: string; points?: number }[];
  };
  return data.hits.map((hit) => ({
    title: hit.title,
    url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
    source: "Hacker News",
    author: hit.author,
    publishedAt: hit.created_at ? new Date(hit.created_at) : null,
    summary: hit.title,
    topics: ["tech"],
    fullTextAllowed: false,
  }));
}

export async function hydrateCandidate(item: FeedItem, extract: boolean): Promise<Candidate | null> {
  let text = item.summary || item.title;
  let html = item.summary ? `<p>${item.summary}</p>` : "";
  let imageUrl: string | undefined;
  let author = item.author;
  let title = item.title;
  if (extract) {
    try {
      const extracted = await extractUrl(item.url);
      if (extracted) {
        text = extracted.text;
        html = extracted.html;
        imageUrl = extracted.imageUrl;
        author = extracted.byline || author;
        title = extracted.title || title;
      }
    } catch {
      // keep feed summary
    }
  }
  const words = wordCount(text);
  if (words < 40 && !item.fullTextAllowed) {
    text = `${item.title}. ${item.summary ?? ""}`.trim();
  }
  if (wordCount(text) < 20) return null;
  return {
    id: newId(),
    url: item.url,
    title,
    source: item.source,
    author,
    publishedAt: item.publishedAt,
    summary: item.summary,
    text,
    html,
    imageUrl,
    wordCount: wordCount(text),
    language: detectLanguage(text),
    topics: item.topics,
    embedding: embedText(`${title} ${text.slice(0, 2000)}`),
    fullTextAllowed: item.fullTextAllowed,
  };
}

export function isFresh(item: { publishedAt: Date | null; saved?: boolean; pinned?: boolean }, now: Date, days = 7): boolean {
  if (item.saved || item.pinned) return true;
  if (!item.publishedAt) return true;
  return now.getTime() - item.publishedAt.getTime() <= days * 24 * 60 * 60 * 1000;
}
