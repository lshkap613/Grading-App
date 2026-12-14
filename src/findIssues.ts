import type { Categories, Score, Issue } from "./types";
import { hasValidPointsPossible } from "./score";

export function findIssues(
  scores: readonly Score[],
  categories: Categories,
): Issue[] {
  const issues: Issue[] = [];
  const seenAttempts = new Set<string>();

  for (const score of scores) {
    const key = `${score.categoryId}:${score.assignmentId}:${score.attempt}`;

    // unknown category issue
    if (!Object.hasOwn(categories, score.categoryId)) {
      issues.push({
        scoreId: score.id,
        kind: "unknown-category",
        categoryId: score.categoryId,
      });
    }

    // invalid pointsPossible issue
    else if (!hasValidPointsPossible(score)) {
      issues.push({
        scoreId: score.id,
        kind: "invalid-points-possible",
        categoryId: score.categoryId,
      });
    }

    // duplicate attempt issue
    else if (seenAttempts.has(key)) {
      issues.push({
        scoreId: score.id,
        kind: "duplicate-attempt",
        categoryId: score.categoryId,
        assignmentId: score.assignmentId,
        attempt: score.attempt,
      });
    } else {
      seenAttempts.add(key);
    }
  }

  return issues;
}
