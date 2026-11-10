import type { CountedScore } from "./types";
import { percentOf } from "./score";

/** Average percentage of a category's counted scores, or null if there are none. */
export function categoryScore(scores: readonly CountedScore[]): number | null {
  const percents = scores.map(percentOf);

  return percents.length === 0
    ? null
    : percents.reduce((sum, percent) => sum + percent, 0) / percents.length;
}
