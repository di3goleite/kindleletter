export type LanguagePref = "en" | "pt" | "both";

export type Candidate = {
  id: string;
  url: string;
  title: string;
  source: string;
  sourceUrl?: string;
  author?: string;
  publishedAt: Date | null;
  summary?: string;
  text: string;
  html?: string;
  imageUrl?: string;
  wordCount: number;
  language?: string;
  topics: string[];
  embedding: number[];
  hnScore?: number;
  hnComments?: number;
  hnId?: number;
  saved?: boolean;
  pinned?: boolean;
  fullTextAllowed: boolean;
  clusterId?: string;
  outletCount?: number;
};

export type ScoredCandidate = Candidate & {
  relevance: number;
  importance: number;
  freshness: number;
  score: number;
  why?: string;
};

export type InterestProfile = {
  topics: string[];
  freeText: string;
  topicWeights: Record<string, number>;
  sourceWeights: Record<string, number>;
  blockedSources: string[];
  language: LanguagePref;
};

export type StoryCluster = {
  id: string;
  members: Candidate[];
  representative: Candidate;
};
