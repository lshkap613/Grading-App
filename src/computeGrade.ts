import { categoryScore } from "./categoryScore";
import type {
  Config,
  CountedScore,
  GradeResult,
  Score,
  ScoreTreatment,
  Weights,
} from "./types";
import { weightedTotal } from "./weightedTotal";
import { roundTotal } from "./roundTotal";
import { letterGrade } from "./letterGrade";
import { findIssues } from "./findIssues";
import { isCounted } from "./score";
import { dropLowest } from "./dropLowest";
import { bestAttempt } from "./bestAttempt";

/** One student's grade from their scores and the class's config. */
export function computeGrade(
  scores: readonly Score[],
  config: Config,
): GradeResult {
  const gradePerCategory: Record<string, number | null> = {};
  const scoreTreatments: Record<string, ScoreTreatment> = {};
  const issues = findIssues(scores, config.categories);
  const scoreIdsWithIssues = new Set(issues.map((issue) => issue.scoreId));

  // only scores without an issue and with a counted status are graded
  const countedScores = scores
    .filter((score) => !scoreIdsWithIssues.has(score.id))
    .filter(isCounted);

  // get the grade for each known category and record how each score was treated
  for (const [categoryId, category] of Object.entries(config.categories)) {
    const inCategory = countedScores.filter(
      (score) => score.categoryId === categoryId,
    );
    const { score, treatments } = gradeCategory(
      inCategory,
      category.dropLowest,
    );
    gradePerCategory[categoryId] = score;
    Object.assign(scoreTreatments, treatments);
  }

  // record of categoryIds to weights
  const weights: Weights = Object.fromEntries(
    Object.entries(config.categories).map(([categoryId, category]) => [
      categoryId,
      category.weight,
    ]),
  );

  // get the rounded, weighted total of all categories
  const rawTotal = weightedTotal(gradePerCategory, weights);
  const roundedTotal =
    rawTotal === null ? null : roundTotal(rawTotal, config.decimalPlaces);

  // get the rounded, weighted total's corresponding letter
  const letter =
    roundedTotal === null ? null : letterGrade(roundedTotal, config.scale);

  return {
    gradePerCategory,
    weightedTotal: roundedTotal,
    letterGrade: letter,
    scoreTreatments,
    issues,
  };
}

/** Grades one category's counted scores and labels how each was used. */
function gradeCategory(inCategory: CountedScore[], dropLowestN: number) {
  const scoreTreatments: Record<string, ScoreTreatment> = {};

  // the better of two attempts, then all but the lowest N
  const best = bestAttempt(inCategory);
  const kept = dropLowest(best, dropLowestN);

  // a score left out by bestAttempt lost to its other attempt; one left out
  // by dropLowest was among the lowest
  const bestIds = new Set(best.map((score) => score.id));
  const keptIds = new Set(kept.map((score) => score.id));
  for (const score of inCategory) {
    if (!bestIds.has(score.id)) {
      scoreTreatments[score.id] = "lower-attempt";
    } else if (!keptIds.has(score.id)) {
      scoreTreatments[score.id] = "dropped-lowest";
    } else {
      scoreTreatments[score.id] = "counted";
    }
  }
  return { score: categoryScore(kept), treatments: scoreTreatments };
}
