import type { CountedScore } from "./types";
import { percentOf, isCounted } from "./score";

/**
 * Calculates the average score for a category based on its scores.
 * Not all scores are counted in the average.
 * Counted scores have status of "entered", "late", or "missing".
 * Dropped, excused, and not-entered scores are ignored, and so are scores
 * with pointsPossible of 0 or less.
 * Missing scores are counted as 0.
 * If there are no counted scores, the average is null.
 */
export function categoryScore(scores: readonly CountedScore[]): number | null {
  const countedScores = scores.filter(isCounted);

  const percents = countedScores.map(percentOf);

  return percents.length === 0
    ? null
    : percents.reduce((sum, percent) => sum + percent, 0) / percents.length;
}
