import { describe, expect, it } from "vitest";
import { findIssues } from "../src/findIssues";
import type { Categories } from "../src/types";
import { entered, excused, missing } from "./helpers";

// Unless a test says otherwise: categories homework and tests. A score gets at
// most one issue (the first that applies, in the order below), and issues are
// listed in the same order as the scores that caused them. Each issue names
// the score that caused it by scoreId.
const categories: Categories = {
  homework: { weight: 50, dropLowest: 0 },
  tests: { weight: 50, dropLowest: 0 },
};

describe("findIssues", () => {
  describe("no issues", () => {
    it("no scores -> []", () => {
      expect(findIssues([], categories)).toEqual([]);
    });

    it("hw1 80, test1 90 -> []", () => {
      expect(
        findIssues(
          [
            entered(80, { assignmentId: "hw1" }),
            entered(90, { assignmentId: "test1", categoryId: "tests" }),
          ],
          categories,
        ),
      ).toEqual([]);
    });
  });

  // The score's category has no entry in categories.
  describe("unknown category", () => {
    it("quizzes 60 -> [unknown-category quizzes]", () => {
      const quiz = entered(60, { categoryId: "quizzes" });
      expect(findIssues([quiz], categories)).toEqual([
        { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
      ]);
    });

    it("quizzes excused -> [unknown-category quizzes] (checked for every status)", () => {
      const quiz = excused({ categoryId: "quizzes" });
      expect(findIssues([quiz], categories)).toEqual([
        { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
      ]);
    });
  });

  // pointsPossible must be greater than 0.
  describe("invalid points possible", () => {
    it("homework 85/0 -> [invalid-points-possible homework]", () => {
      const homework = entered(85, { pointsPossible: 0 });
      expect(findIssues([homework], categories)).toEqual([
        {
          scoreId: homework.id,
          kind: "invalid-points-possible",
          categoryId: "homework",
        },
      ]);
    });

    it("homework missing out of -10 -> [invalid-points-possible homework] (checked for every status)", () => {
      const homework = missing({ pointsPossible: -10 });
      expect(findIssues([homework], categories)).toEqual([
        {
          scoreId: homework.id,
          kind: "invalid-points-possible",
          categoryId: "homework",
        },
      ]);
    });
  });

  // A later score with the same assignment and attempt number is a duplicate;
  // the first one listed is the one that counts.
  describe("duplicate attempts", () => {
    it("hw1 80 attempt 1, hw1 90 attempt 1 -> [duplicate-attempt hw1 attempt 1] (only the second is reported)", () => {
      const first = entered(80, { assignmentId: "hw1" });
      const duplicate = entered(90, { assignmentId: "hw1" });
      expect(findIssues([first, duplicate], categories)).toEqual([
        {
          scoreId: duplicate.id,
          kind: "duplicate-attempt",
          categoryId: "homework",
          assignmentId: "hw1",
          attempt: 1,
        },
      ]);
    });

    it("hw1 80 attempt 2, hw1 90 attempt 2 -> [duplicate-attempt hw1 attempt 2]", () => {
      const first = entered(80, { assignmentId: "hw1", attempt: 2 });
      const duplicate = entered(90, { assignmentId: "hw1", attempt: 2 });
      expect(findIssues([first, duplicate], categories)).toEqual([
        {
          scoreId: duplicate.id,
          kind: "duplicate-attempt",
          categoryId: "homework",
          assignmentId: "hw1",
          attempt: 2,
        },
      ]);
    });

    it("hw1 80 attempt 1, hw1 90 attempt 2 -> [] (a retake is not a duplicate)", () => {
      expect(
        findIssues(
          [
            entered(80, { assignmentId: "hw1" }),
            entered(90, { assignmentId: "hw1", attempt: 2 }),
          ],
          categories,
        ),
      ).toEqual([]);
    });

    it("hw1 85 homework, hw1 90 tests (both attempt 1) -> [] (same assignmentId in different categories is not a duplicate)", () => {
      expect(
        findIssues(
          [
            entered(85, { assignmentId: "hw1" }),
            entered(90, { assignmentId: "hw1", categoryId: "tests" }),
          ],
          categories,
        ),
      ).toEqual([]);
    });

    it("hw1 80 attempt 1, hw2 90 attempt 1 -> [] (different assignments)", () => {
      expect(
        findIssues(
          [
            entered(80, { assignmentId: "hw1" }),
            entered(90, { assignmentId: "hw2" }),
          ],
          categories,
        ),
      ).toEqual([]);
    });

    it("hw1 80, hw1 90, hw1 70 (all attempt 1) -> two duplicate-attempt issues (every copy after the first)", () => {
      const first = entered(80, { assignmentId: "hw1" });
      const second = entered(90, { assignmentId: "hw1" });
      const third = entered(70, { assignmentId: "hw1" });
      const duplicateOf = (scoreId: string) => ({
        scoreId,
        kind: "duplicate-attempt",
        categoryId: "homework",
        assignmentId: "hw1",
        attempt: 1,
      });
      expect(findIssues([first, second, third], categories)).toEqual([
        duplicateOf(second.id),
        duplicateOf(third.id),
      ]);
    });

    it("hw1 excused attempt 1, hw1 90 attempt 1 -> [duplicate-attempt hw1 attempt 1] (checked for every status)", () => {
      const first = excused({ assignmentId: "hw1" });
      const duplicate = entered(90, { assignmentId: "hw1" });
      expect(findIssues([first, duplicate], categories)).toEqual([
        {
          scoreId: duplicate.id,
          kind: "duplicate-attempt",
          categoryId: "homework",
          assignmentId: "hw1",
          attempt: 1,
        },
      ]);
    });
  });

  // One issue per score, and issues follow score order.
  describe("several issues", () => {
    it("quizzes 75/0 -> [unknown-category quizzes] (unknown-category wins over invalid-points-possible)", () => {
      const quiz = entered(75, { pointsPossible: 0, categoryId: "quizzes" });
      expect(findIssues([quiz], categories)).toEqual([
        { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
      ]);
    });

    it("hw1 80, hw1 90/0 (both attempt 1) -> [invalid-points-possible homework] (invalid-points-possible wins over duplicate-attempt)", () => {
      const first = entered(80, { assignmentId: "hw1" });
      const invalid = entered(90, { assignmentId: "hw1", pointsPossible: 0 });
      expect(findIssues([first, invalid], categories)).toEqual([
        {
          scoreId: invalid.id,
          kind: "invalid-points-possible",
          categoryId: "homework",
        },
      ]);
    });

    it("hw1 90/0, hw1 80 (both attempt 1) -> [invalid-points-possible on the first] (a score with another issue does not claim the attempt, so the valid copy is not a duplicate)", () => {
      const invalid = entered(90, { assignmentId: "hw1", pointsPossible: 0 });
      const valid = entered(80, { assignmentId: "hw1" });
      expect(findIssues([invalid, valid], categories)).toEqual([
        {
          scoreId: invalid.id,
          kind: "invalid-points-possible",
          categoryId: "homework",
        },
      ]);
    });

    it("hw1 80 quizzes, hw1 90 quizzes (both attempt 1) -> two unknown-category issues, no duplicate-attempt", () => {
      const first = entered(80, { assignmentId: "hw1", categoryId: "quizzes" });
      const second = entered(90, {
        assignmentId: "hw1",
        categoryId: "quizzes",
      });
      expect(findIssues([first, second], categories)).toEqual([
        { scoreId: first.id, kind: "unknown-category", categoryId: "quizzes" },
        { scoreId: second.id, kind: "unknown-category", categoryId: "quizzes" },
      ]);
    });

    it("quizzes 85, homework 85/0, hw1 80, hw1 90 -> [unknown-category, invalid-points-possible, duplicate-attempt] (in score order)", () => {
      const quiz = entered(85, { categoryId: "quizzes" });
      const invalid = entered(85, { pointsPossible: 0 });
      const first = entered(80, { assignmentId: "hw1" });
      const duplicate = entered(90, { assignmentId: "hw1" });
      expect(findIssues([quiz, invalid, first, duplicate], categories)).toEqual(
        [
          { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
          {
            scoreId: invalid.id,
            kind: "invalid-points-possible",
            categoryId: "homework",
          },
          {
            scoreId: duplicate.id,
            kind: "duplicate-attempt",
            categoryId: "homework",
            assignmentId: "hw1",
            attempt: 1,
          },
        ],
      );
    });
  });
});
