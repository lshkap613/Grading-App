import { categoryScore } from "./categoryScore";
import type { Config, GradeResult, Score, Weights } from "./types";
import { weightedTotal } from "./weightedTotal";
import { roundTotal } from "./roundTotal";
import { letterGrade } from "./letterGrade";
import { findIssues } from "./findIssues";
import { isCounted } from "./score";
import { dropLowest } from "./dropLowest";
import { bestAttempt } from "./bestAttempt";

export function computeGrade(
  scores: readonly Score[],
  config: Config,
): GradeResult {
  const gradePerCategory: Record<string, number | null> = {};
  const issues = findIssues(scores, config.categories);

  const countedScores = scores.filter(isCounted);

  // get the grade for each known category
  for (const [categoryId, category] of Object.entries(config.categories)) {
    const inCategory = countedScores.filter(
      (score) => score.categoryId === categoryId,
    );
    gradePerCategory[categoryId] = categoryScore(
      dropLowest(bestAttempt(inCategory), category.dropLowest),
    );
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
    scoreTreatments: {},
    issues,
  };
}
