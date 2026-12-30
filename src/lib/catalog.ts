export type TopicId =
  | "ai"
  | "startups"
  | "tech"
  | "finance"
  | "science"
  | "design"
  | "brazil"
  | "world"
  | "sports"
  | "culture";

export type CatalogFeed = {
  title: string;
  url: string;
  topics: TopicId[];
  language: "en" | "pt";
};

export const TOPICS: { id: TopicId; en: string; pt: string }[] = [
  { id: "ai", en: "AI engineering", pt: "Engenharia de IA" },
  { id: "startups", en: "Startups", pt: "Startups" },
  { id: "tech", en: "Tech", pt: "Tecnologia" },
  { id: "finance", en: "Finance", pt: "Finanças" },
  { id: "science", en: "Science", pt: "Ciência" },
  { id: "design", en: "Design", pt: "Design" },
  { id: "brazil", en: "Brazil news", pt: "Notícias do Brasil" },
  { id: "world", en: "World news", pt: "Mundo" },
  { id: "sports", en: "Sports", pt: "Esportes" },
  { id: "culture", en: "Culture", pt: "Cultura" },
];

export const STARTER_EDITIONS = [
  {
    id: "ai-engineering",
    en: "AI Engineering",
    pt: "Engenharia de IA",
    blurbEn: "Models, tools, and the craft of shipping AI.",
    blurbPt: "Modelos, ferramentas e o ofício de colocar IA em produção.",
    topics: ["ai", "tech"] as TopicId[],
  },
  {
    id: "startups-tech",
    en: "Startups & Tech",
    pt: "Startups e tech",
    blurbEn: "What builders are shipping, funding, and arguing about.",
    blurbPt: "O que founders estão lançando, captando e discutindo.",
    topics: ["startups", "tech"] as TopicId[],
  },
  {
    id: "brazilian-tech",
    en: "Brazilian Tech",
    pt: "Tech brasileira",
    blurbEn: "Brazil's tech, business, and policy in one calm briefing.",
    blurbPt: "Tecnologia, negócios e política do Brasil em um briefing calmo.",
    topics: ["brazil", "tech"] as TopicId[],
  },
  {
    id: "world-15",
    en: "World in 15 minutes",
    pt: "O mundo em 15 minutos",
    blurbEn: "The few world stories worth knowing before coffee.",
    blurbPt: "As poucas histórias do mundo que valem antes do café.",
    topics: ["world"] as TopicId[],
  },
] as const;

export const DEFAULT_FEEDS: CatalogFeed[] = [
  { title: "Simon Willison", url: "https://simonwillison.net/atom/everything/", topics: ["ai", "tech"], language: "en" },
  { title: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", topics: ["ai"], language: "en" },
  { title: "OpenAI News", url: "https://openai.com/news/rss.xml", topics: ["ai"], language: "en" },
  { title: "The Batch", url: "https://www.deeplearning.ai/the-batch/feed/", topics: ["ai"], language: "en" },
  { title: "Hacker News", url: "https://hnrss.org/frontpage", topics: ["tech", "startups", "ai"], language: "en" },
  { title: "Stratechery", url: "https://stratechery.com/feed/", topics: ["tech", "startups"], language: "en" },
  { title: "Y Combinator", url: "https://www.ycombinator.com/blog/rss", topics: ["startups"], language: "en" },
  { title: "TechCrunch", url: "https://techcrunch.com/feed/", topics: ["startups", "tech"], language: "en" },
  { title: "The Verge", url: "https://www.theverge.com/rss/index.xml", topics: ["tech"], language: "en" },
  { title: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index", topics: ["tech", "science"], language: "en" },
  { title: "MIT Technology Review", url: "https://www.technologyreview.com/feed/", topics: ["tech", "science", "ai"], language: "en" },
  { title: "Bloomberg Markets", url: "https://feeds.bloomberg.com/markets/news.rss", topics: ["finance"], language: "en" },
  { title: "The Economist Finance", url: "https://www.economist.com/finance-and-economics/rss.xml", topics: ["finance"], language: "en" },
  { title: "Quanta Magazine", url: "https://www.quantamagazine.org/feed/", topics: ["science"], language: "en" },
  { title: "NASA", url: "https://www.nasa.gov/rss/dyn/breaking_news.rss", topics: ["science"], language: "en" },
  { title: "Smashing Magazine", url: "https://www.smashingmagazine.com/feed/", topics: ["design"], language: "en" },
  { title: "Sidebar", url: "https://sidebar.io/feed.xml", topics: ["design"], language: "en" },
  { title: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", topics: ["world"], language: "en" },
  { title: "Reuters World", url: "https://www.reutersagency.com/feed/?best-topics=world&post_type=best", topics: ["world"], language: "en" },
  { title: "NPR News", url: "https://feeds.npr.org/1001/rss.xml", topics: ["world"], language: "en" },
  { title: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml", topics: ["sports"], language: "en" },
  { title: "The Guardian Culture", url: "https://www.theguardian.com/culture/rss", topics: ["culture"], language: "en" },
  { title: "Tecnoblog", url: "https://tecnoblog.net/feed/", topics: ["brazil", "tech"], language: "pt" },
  { title: "Olhar Digital", url: "https://olhardigital.com.br/feed/", topics: ["brazil", "tech"], language: "pt" },
  { title: "Tecmundo", url: "https://rss.tecmundo.com.br/feed", topics: ["brazil", "tech"], language: "pt" },
  { title: "Canaltech", url: "https://canaltech.com.br/rss/", topics: ["brazil", "tech"], language: "pt" },
  { title: "StartSe", url: "https://www.startse.com/feed/", topics: ["brazil", "startups"], language: "pt" },
  { title: "Brazil Journal", url: "https://braziljournal.com/feed/", topics: ["brazil", "finance"], language: "pt" },
  { title: "InfoMoney", url: "https://www.infomoney.com.br/feed/", topics: ["brazil", "finance"], language: "pt" },
  { title: "G1 Tecnologia", url: "https://g1.globo.com/rss/g1/tecnologia/", topics: ["brazil", "tech"], language: "pt" },
  { title: "G1 Mundo", url: "https://g1.globo.com/rss/g1/mundo/", topics: ["brazil", "world"], language: "pt" },
  { title: "BBC Brasil", url: "https://feeds.bbci.co.uk/portuguese/rss.xml", topics: ["brazil", "world"], language: "pt" },
  { title: "Folha Ciência", url: "https://feeds.folha.uol.com.br/ciencia/rss091.xml", topics: ["brazil", "science"], language: "pt" },
  { title: "ge", url: "https://ge.globo.com/rss/ge/", topics: ["brazil", "sports"], language: "pt" },
];

export function feedsForTopics(topics: string[], language: "en" | "pt" | "both"): CatalogFeed[] {
  return DEFAULT_FEEDS.filter((feed) => {
    const topicHit = topics.length === 0 || feed.topics.some((topic) => topics.includes(topic));
    const langHit = language === "both" || feed.language === language;
    return topicHit && langHit;
  });
}
