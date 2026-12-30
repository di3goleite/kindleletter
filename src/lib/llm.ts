import { env } from "./env";
import { extractiveTakeaways, firstSentences } from "./pipeline/text";
import type { ScoredCandidate } from "./pipeline/types";

export type LlmPick = {
  id: string;
  why: string;
};

async function chat(messages: { role: string; content: string }[]): Promise<string | null> {
  if (!env.openaiApiKey) return null;
  const response = await fetch(`${env.openaiBaseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.openaiApiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: env.openaiModel,
      temperature: 0.2,
      messages,
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? null;
}

export async function llmPick(
  candidates: ScoredCandidate[],
  budgetMinutes: number,
  language: string,
): Promise<LlmPick[] | null> {
  const payload = candidates.slice(0, 30).map((item) => ({
    id: item.id,
    title: item.title,
    source: item.source,
    topics: item.topics,
    minutes: Math.max(1, Math.round(item.wordCount / 220)),
    snippet: (item.summary || item.text).slice(0, 280),
  }));
  const content = await chat([
    {
      role: "system",
      content:
        "You edit a calm, high-signal morning newspaper. Prefer long-form reporting and essays. Skip deals, coupons, and thin posts. Keep topic diversity. Return JSON only: {\"picks\":[{\"id\":\"...\",\"why\":\"one sentence on why this matters\"}]}",
    },
    {
      role: "user",
      content: JSON.stringify({ budgetMinutes, language, candidates: payload }),
    },
  ]);
  if (!content) return null;
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim()) as { picks?: LlmPick[] };
    return parsed.picks ?? null;
  } catch {
    return null;
  }
}

export async function summarizeArticle(title: string, text: string, language: string): Promise<{
  summary: string;
  takeaways: string[];
  why: string;
}> {
  const fallback = {
    summary: firstSentences(text, 2) || title,
    takeaways: extractiveTakeaways(text, 3),
    why: `Worth your morning because ${title.replace(/\.$/, "")} is moving quickly across the sources you follow.`,
  };
  const content = await chat([
    {
      role: "system",
      content:
        "Summarize for a Kindle morning paper. Return JSON: {\"summary\":\"1-2 sentences\",\"takeaways\":[\"..\",\"..\",\"..\"],\"why\":\"why this matters in one sentence\"}. Match the requested language.",
    },
    { role: "user", content: JSON.stringify({ language, title, text: text.slice(0, 6000) }) },
  ]);
  if (!content) return fallback;
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim()) as {
      summary?: string;
      takeaways?: string[];
      why?: string;
    };
    return {
      summary: parsed.summary || fallback.summary,
      takeaways: parsed.takeaways?.slice(0, 3) || fallback.takeaways,
      why: parsed.why || fallback.why,
    };
  } catch {
    return fallback;
  }
}
