import type { CountedScore, Score } from "./types";

export function hasValidPointsPossible(score: Score): boolean {
  return score.pointsPossible > 0;
}

export function percentOf(score: CountedScore): number {
  if (score.status === "missing") {
    return 0;
  }
  return (score.points / score.pointsPossible) * 100;
}

/** Whether a score counts toward the grade: entered, late or missing, with valid pointsPossible. */
export function isCounted(score: Score): score is CountedScore {
  return (
    (score.status === "entered" ||
      score.status === "late" ||
      score.status === "missing") &&
    hasValidPointsPossible(score)
  );
}
