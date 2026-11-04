import type { Categories, Score, Issue } from "./types";
import { hasValidPointsPossible } from "./score";

export function findIssues(
  scores: readonly Score[],
  categories: Categories,
): Issue[] {
  const issues: Issue[] = [];
  const seenAttempts = new Set<string>();

  for (const score of scores) {
    const key = `${score.assignmentId}:${score.attempt}`;

    // unknown category issue
    if (!Object.hasOwn(categories, score.categoryId)) {
      issues.push({ kind: "unknown-category", categoryId: score.categoryId });
    }

    // invalid pointsPossible issue
    else if (!hasValidPointsPossible(score)) {
      issues.push({
        kind: "invalid-points-possible",
        categoryId: score.categoryId,
      });
    }

    // duplicate attempt issue
    else if (seenAttempts.has(key)) {
      issues.push({
        kind: "duplicate-attempt",
        categoryId: score.categoryId,
        assignmentId: score.assignmentId,
        attempt: score.attempt,
      });
    }
    seenAttempts.add(key);
  }

  return issues;
}
