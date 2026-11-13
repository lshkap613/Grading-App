import type { CountedScore } from "./types";
import { percentOf } from "./score";

/**
 * Leaves out the n lowest-percentage scores (at most all
 * but one); ties drop the older, then the lower assignmentId.
 */
export function dropLowest(
  scores: readonly CountedScore[],
  n: number,
): readonly CountedScore[] {
  const dropCount = Math.min(n, scores.length - 1);
  if (dropCount <= 0) return scores;

  const scoresCopy = [...scores];
  scoresCopy.sort((a, b) => {
    const byPercent = percentOf(b) - percentOf(a);
    if (byPercent !== 0) return byPercent;

    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;

    return b.assignmentId.localeCompare(a.assignmentId);
  });

  const toDrop = new Set(scoresCopy.slice(-dropCount));
  return scores.filter((score) => !toDrop.has(score));
}
