import { mkdir, writeFile } from "node:fs/promises";
import { fetchFeed, fetchHackerNews, hydrateCandidate, isFresh } from "../src/lib/pipeline/collect";
import { clusterStories } from "../src/lib/pipeline/cluster";
import { cosine } from "../src/lib/pipeline/embed";
import { filterCandidates } from "../src/lib/pipeline/quality";
import { addExploration, applyCaps, mmrSelect, scoreCandidate } from "../src/lib/pipeline/score";
import { capByReadingBudget } from "../src/lib/pipeline/budget";
import { extractiveTakeaways, firstSentences } from "../src/lib/pipeline/text";
import { llmPick, summarizeArticle } from "../src/lib/llm";
import { buildEpub } from "../src/lib/epub/build";
import { editionTitle, formatEditionDate } from "../src/lib/schedule";
import type { Candidate, InterestProfile, ScoredCandidate } from "../src/lib/pipeline/types";

const feeds = [
  { title: "Simon Willison", url: "https://simonwillison.net/atom/everything/", topics: ["ai"] },
  { title: "Quanta Magazine", url: "https://www.quantamagazine.org/feed/", topics: ["science"] },
  { title: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index", topics: ["tech"] },
  { title: "MIT Technology Review", url: "https://www.technologyreview.com/feed/", topics: ["tech", "ai"] },
  { title: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", topics: ["world"] },
  { title: "Stratechery", url: "https://stratechery.com/feed/", topics: ["tech", "startups"] },
];

const profile: InterestProfile = {
  topics: ["ai", "tech", "science", "world"],
  freeText: "AI engineering",
  topicWeights: {},
  sourceWeights: {},
  blockedSources: [],
  language: "en",
};

const now = new Date();
const items = [];
for (const feed of feeds) {
  try {
    items.push(...(await fetchFeed(feed.url, feed.title, feed.topics, false)).slice(0, 8));
  } catch (error) {
    console.warn("feed failed", feed.title, error);
  }
}
try {
  items.push(...(await fetchHackerNews(18)));
} catch {
  // optional
}

const candidates: Candidate[] = [];
for (const item of items) {
  if (!isFresh(item, now)) continue;
  const hydrated = await hydrateCandidate(item, true);
  if (hydrated) candidates.push(hydrated);
  if (candidates.length >= 36) break;
}

const filtered = filterCandidates(candidates, profile.language);
if (filtered.length === 0) {
  throw new Error("No candidates collected from public feeds");
}

const clusters = clusterStories(filtered);
const scored = clusters.map((cluster) => scoreCandidate(cluster.representative, profile, now));
let ranked: ScoredCandidate[] = applyCaps(addExploration(mmrSelect(applyCaps(scored, 2, 2), 24), scored, 1), 2, 2);
const llm = await llmPick(ranked, 30, "en");
if (llm?.length) {
  const byId = new Map(ranked.map((item) => [item.id, item]));
  const picked: ScoredCandidate[] = [];
  for (const pick of llm) {
    const item = byId.get(pick.id);
    if (item) picked.push({ ...item, why: pick.why });
  }
  if (picked.length >= 3) ranked = picked;
}
const unique = ranked.filter(
  (item, index, all) => !all.slice(0, index).some((other) => cosine(other.embedding, item.embedding) >= 0.8),
);
const picks = capByReadingBudget(unique, 30);

const articles = [];
for (const [index, pick] of picks.entries()) {
  const summary = await summarizeArticle(pick.title, pick.text, "en");
  articles.push({
    id: pick.id,
    title: pick.title,
    source: pick.source,
    author: pick.author,
    publishedAt: pick.publishedAt,
    url: pick.url,
    section: pick.topics[0] || "general",
    why: pick.why || summary.why || firstSentences(pick.text, 1),
    html: pick.html || `<p>${pick.text}</p>`,
    text: pick.text,
    summary: summary.summary,
    takeaways: summary.takeaways.length ? summary.takeaways : extractiveTakeaways(pick.text, 3),
    imageUrl: pick.imageUrl,
    minutes: Math.max(3, pick.minutes),
    fullText: pick.fullTextAllowed,
    moreUrl: `https://kindleletter.com/f/demo-up-${index}`,
    lessUrl: `https://kindleletter.com/f/demo-down-${index}`,
  });
}

const bytes = await buildEpub({
  title: editionTitle(now, "America/Bahia"),
  editionName: "Morning edition",
  editionNumber: 1,
  dateLabel: formatEditionDate(now, "en-GB", "America/Bahia"),
  language: "en",
  articles,
});

await mkdir("data/demo", { recursive: true });
const out = "data/demo/kindle-letter-demo.epub";
await writeFile(out, bytes);
console.log(`wrote ${out} (${bytes.length} bytes, ${picks.length} stories)`);
for (const pick of picks) {
  console.log(`- [${pick.topics[0]}] ${pick.title} · ${pick.source} · ${pick.wordCount} words · hn ${pick.hnScore ?? "-"}`);
}
