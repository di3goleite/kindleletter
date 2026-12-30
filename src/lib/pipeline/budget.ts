import { readingMinutes } from "./text";
import type { ScoredCandidate } from "./types";

export type BudgetPick = ScoredCandidate & { minutes: number };

export function capByReadingBudget(
  candidates: ScoredCandidate[],
  budgetMinutes: number,
): BudgetPick[] {
  const maxPieces = budgetMinutes <= 15 ? 5 : budgetMinutes <= 30 ? 7 : 8;
  const minPieces = budgetMinutes <= 15 ? 3 : 4;
  const picked: BudgetPick[] = [];
  let used = 0;

  for (const candidate of candidates) {
    if (picked.length >= maxPieces) break;
    const minutes = candidate.fullTextAllowed
      ? readingMinutes(candidate.wordCount || 400)
      : Math.max(2, readingMinutes(Math.min(candidate.wordCount || 400, 360)));
    if (picked.length >= minPieces && used + minutes > budgetMinutes) continue;
    if (used + minutes > budgetMinutes + 4 && picked.length >= minPieces) continue;
    picked.push({ ...candidate, minutes });
    used += minutes;
  }

  if (picked.length === 0 && candidates[0]) {
    picked.push({
      ...candidates[0],
      minutes: readingMinutes(candidates[0].wordCount || 400),
    });
  }
  return picked;
}

export function totalMinutes(picks: { minutes: number }[]): number {
  return picks.reduce((sum, item) => sum + item.minutes, 0);
}
