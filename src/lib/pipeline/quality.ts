import { detectLanguage } from "./text";
import type { Candidate, LanguagePref } from "./types";

const DEAL =
  /\b(desconto|descontos|oferta|ofertas|cupom|cupons|coupon|promo(?:ção|cao)?|%\s*off|mais barato|sem juros|black friday|affiliate|patrocinado|sponsored|deal of the day|on sale|preço caiu|saiu por)\b/i;
const CLICKBAIT =
  /(you won't believe|shocking|this one trick|what happened next|ninguém esperava|o que aconteceu depois|você não vai acreditar)/i;
const LOW_SIGNAL_ALERT = /\b(golpe|golpes|scam alert|alerta de golpe)\b/i;

export function languageOf(candidate: Pick<Candidate, "title" | "text" | "language">): "en" | "pt" | "other" {
  const detected = detectLanguage(`${candidate.title}. ${candidate.text.slice(0, 1200)}`);
  if (detected !== "other") return detected;
  if (candidate.language === "en" || candidate.language === "pt") return candidate.language;
  return "other";
}

export function languageAllowed(candidate: Candidate, language: LanguagePref): boolean {
  if (language === "both") return true;
  const detected = languageOf(candidate);
  if (detected === "other") return language === "en";
  return detected === language;
}

export function isLowSignal(candidate: Candidate): boolean {
  if (candidate.saved || candidate.pinned) return false;
  const title = candidate.title;
  if (DEAL.test(title) || CLICKBAIT.test(title)) return true;
  if (LOW_SIGNAL_ALERT.test(title) && candidate.wordCount < 700) return true;
  if (/^ask hn:/i.test(title)) return true;
  if (candidate.wordCount < 350) return true;
  if (/[!?]{2,}/.test(title)) return true;
  return false;
}

export function filterCandidates(candidates: Candidate[], language: LanguagePref): Candidate[] {
  return candidates.filter((candidate) => languageAllowed(candidate, language) && !isLowSignal(candidate));
}

export function longformBoost(candidate: Candidate): number {
  if (candidate.wordCount >= 1600) return 0.35;
  if (candidate.wordCount >= 900) return 0.18;
  if (candidate.wordCount < 280) return -0.2;
  return 0;
}
