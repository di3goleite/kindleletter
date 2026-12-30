import { mkdir, writeFile } from "node:fs/promises";
import { fetchFeed, fetchHackerNews, hydrateCandidate, isFresh } from "../src/lib/pipeline/collect";
import { clusterStories } from "../src/lib/pipeline/cluster";
import { addExploration, applyCaps, mmrSelect, scoreCandidate } from "../src/lib/pipeline/score";
import { capByReadingBudget } from "../src/lib/pipeline/budget";
import { firstSentences, extractiveTakeaways } from "../src/lib/pipeline/text";
import { buildEpub } from "../src/lib/epub/build";
import { editionTitle, formatEditionDate } from "../src/lib/schedule";
import type { Candidate, InterestProfile } from "../src/lib/pipeline/types";

const feeds = [
  { title: "Simon Willison", url: "https://simonwillison.net/atom/everything/", topics: ["ai"] },
  { title: "Hacker News", url: "https://hnrss.org/frontpage", topics: ["tech"] },
  { title: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", topics: ["world"] },
  { title: "Tecnoblog", url: "https://tecnoblog.net/feed/", topics: ["brazil"] },
];

const profile: InterestProfile = {
  topics: ["ai", "tech", "brazil", "world"],
  freeText: "AI engineering",
  topicWeights: {},
  sourceWeights: {},
  blockedSources: [],
  language: "both",
};

const now = new Date();
const items = [];
for (const feed of feeds) {
  try {
    items.push(...(await fetchFeed(feed.url, feed.title, feed.topics, false)).slice(0, 6));
  } catch (error) {
    console.warn("feed failed", feed.title, error);
  }
}
try {
  items.push(...(await fetchHackerNews(10)));
} catch {
  // optional
}

const candidates: Candidate[] = [];
for (const item of items) {
  if (!isFresh(item, now)) continue;
  const hydrated = await hydrateCandidate(item, true);
  if (hydrated) candidates.push(hydrated);
  if (candidates.length >= 24) break;
}

if (candidates.length === 0) {
  throw new Error("No candidates collected from public feeds");
}

const clusters = clusterStories(candidates);
const scored = clusters.map((cluster) => scoreCandidate(cluster.representative, profile, now));
const ranked = addExploration(mmrSelect(applyCaps(scored), 20), scored, 1);
const picks = capByReadingBudget(ranked, 30);

const bytes = await buildEpub({
  title: editionTitle(now, "America/Bahia"),
  editionName: "Demo edition",
  editionNumber: 1,
  dateLabel: formatEditionDate(now, "en-GB", "America/Bahia"),
  language: "en",
  articles: picks.map((pick, index) => ({
    id: pick.id,
    title: pick.title,
    source: pick.source,
    author: pick.author,
    publishedAt: pick.publishedAt,
    url: pick.url,
    section: pick.topics[0] || "general",
    why: `${pick.source} is covering a story worth the morning.`,
    html: pick.html || `<p>${pick.text}</p>`,
    text: pick.text,
    summary: firstSentences(pick.text, 2),
    takeaways: extractiveTakeaways(pick.text, 3),
    imageUrl: pick.imageUrl,
    minutes: Math.max(2, pick.minutes),
    fullText: false,
    moreUrl: `https://kindleletter.com/f/demo-up-${index}`,
    lessUrl: `https://kindleletter.com/f/demo-down-${index}`,
  })),
});

await mkdir("data/demo", { recursive: true });
const out = "data/demo/kindle-letter-demo.epub";
await writeFile(out, bytes);
console.log(`wrote ${out} (${bytes.length} bytes, ${picks.length} stories)`);
