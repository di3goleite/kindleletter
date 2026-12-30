const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "at", "by", "from",
  "is", "are", "was", "were", "be", "as", "that", "this", "it", "its", "into", "about",
  "o", "a", "os", "as", "de", "da", "do", "das", "dos", "e", "em", "um", "uma", "para",
  "com", "no", "na", "por", "que", "se",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/g)
    .filter((token) => token.length > 2 && !STOP.has(token));
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 220));
}

export function jaccard(a: string[], b: string[]): number {
  const sa = new Set(a);
  const sb = new Set(b);
  let inter = 0;
  for (const item of sa) if (sb.has(item)) inter += 1;
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function normalizeProse(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/([.!?])([A-ZÁÉÍÓÚÂÊÔÃÕ])/g, "$1 $2")
    .trim();
}

export function firstSentences(text: string, count: number): string {
  const parts = normalizeProse(text)
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const picked = parts.slice(0, count).join(" ");
  return picked.length > 420 ? `${picked.slice(0, 417).trim()}…` : picked;
}

export function extractiveTakeaways(text: string, count = 3): string[] {
  const sentences = normalizeProse(text)
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 40 && part.length < 240);
  const scored = sentences.map((sentence, index) => ({
    sentence,
    score: tokenize(sentence).length + (index < 4 ? 3 : 0),
  }));
  scored.sort((a, b) => b.score - a.score);
  const picked: string[] = [];
  for (const item of scored) {
    if (picked.some((existing) => jaccard(tokenize(existing), tokenize(item.sentence)) > 0.6)) {
      continue;
    }
    picked.push(item.sentence);
    if (picked.length >= count) break;
  }
  while (picked.length < count && sentences[picked.length]) {
    picked.push(sentences[picked.length]);
  }
  return picked.slice(0, count);
}

export function detectLanguage(text: string): "en" | "pt" | "other" {
  const sample = ` ${text.toLowerCase()} `;
  const pt = [" que ", " não ", " para ", " uma ", " com ", " os ", " das ", " pelo "].filter((w) =>
    sample.includes(w),
  ).length;
  const en = [" the ", " and ", " of ", " to ", " in ", " that ", " for ", " with "].filter((w) =>
    sample.includes(w),
  ).length;
  if (pt >= en + 1 && pt >= 2) return "pt";
  if (en >= 2) return "en";
  return "other";
}
