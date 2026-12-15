import { describe, expect, it } from "vitest";
import { DEFAULT_SCALE } from "../src/defaults";
import type { Config } from "../src/types";
import { computeGrade } from "../src/computeGrade";
import { dropped, entered, excused, missing, notEntered } from "./helpers";

// Unless a test says otherwise: categories homework and tests, weight 50 each, dropLowest 0, the default
// scale, decimalPlaces 0, and every score is out of 100.
// Issues are listed in the same order as the scores that caused them.
// scoreTreatments has an entry only for graded scores (keyed by score id);
// excused, dropped, not-entered scores and scores with an issue have none.
const config: Config = {
  scale: DEFAULT_SCALE,
  categories: {
    homework: { weight: 50, dropLowest: 0 },
    tests: { weight: 50, dropLowest: 0 },
  },
  decimalPlaces: 0,
};

describe("computeGrade", () => {
  describe("no counted scores", () => {
    it("no scores -> {gradePerCategory: {homework: null, tests: null}, weightedTotal: null, letterGrade: null, issues: []}", () => {
      expect(computeGrade([], config)).toEqual({
        gradePerCategory: { homework: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [],
      });
    });
    it("only not-entered scores -> {gradePerCategory: {homework: null, tests: null}, weightedTotal: null, letterGrade: null, issues: []}", () => {
      expect(
        computeGrade(
          [notEntered(), notEntered({ categoryId: "tests" })],
          config,
        ),
      ).toEqual({
        gradePerCategory: { homework: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [],
      });
    });
    it("homework dropped 17, tests dropped 45 -> {gradePerCategory: {homework: null, tests: null}, weightedTotal: null, letterGrade: null, issues: []}", () => {
      expect(
        computeGrade(
          [dropped(17), dropped(45, { categoryId: "tests" })],
          config,
        ),
      ).toEqual({
        gradePerCategory: { homework: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [],
      });
    });
  });

  describe("grouping and issues", () => {
    it("homework 85 -> {gradePerCategory: {homework: 85, tests: null}, weightedTotal: 85, letterGrade: 'B', issues: []}", () => {
      const homework = entered(85);
      expect(computeGrade([homework], config)).toEqual({
        gradePerCategory: { homework: 85, tests: null },
        weightedTotal: 85,
        letterGrade: "B",
        scoreTreatments: { [homework.id]: "counted" },
        issues: [],
      });
    });

    it("homework 85, quizzes 60 (categoryId not in weights) -> {gradePerCategory: {homework: 85, tests: null}, weightedTotal: 85, letterGrade: 'B', issues: [{kind: 'unknown-category', categoryId: 'quizzes'}]}", () => {
      const homework = entered(85);
      const quiz = entered(60, { categoryId: "quizzes" });
      expect(computeGrade([homework, quiz], config)).toEqual({
        gradePerCategory: { homework: 85, tests: null },
        weightedTotal: 85,
        letterGrade: "B",
        scoreTreatments: { [homework.id]: "counted" },
        issues: [
          { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
        ],
      });
    });

    it("homework 85/0 -> {gradePerCategory: {homework: null, tests: null}, weightedTotal: null, letterGrade: null, issues: [{kind: 'invalid-points-possible', categoryId: 'homework'}]}", () => {
      const invalid = entered(85, { pointsPossible: 0 });
      expect(computeGrade([invalid], config)).toEqual({
        gradePerCategory: { homework: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [
          {
            scoreId: invalid.id,
            kind: "invalid-points-possible",
            categoryId: "homework",
          },
        ],
      });
    });

    it("homework 80, homework 5/0 -> {gradePerCategory: {homework: 80, tests: null}, weightedTotal: 80, letterGrade: 'B-', issues: [{kind: 'invalid-points-possible', categoryId: 'homework'}]}", () => {
      const valid = entered(80);
      const invalid = entered(5, { pointsPossible: 0 });
      expect(computeGrade([valid, invalid], config)).toEqual({
        gradePerCategory: { homework: 80, tests: null },
        weightedTotal: 80,
        letterGrade: "B-",
        scoreTreatments: { [valid.id]: "counted" },
        issues: [
          {
            scoreId: invalid.id,
            kind: "invalid-points-possible",
            categoryId: "homework",
          },
        ],
      });
    });

    it("quizzes 85, homework 85/0 -> {gradePerCategory: {homework: null, tests: null}, weightedTotal: null, letterGrade: null, issues: [{kind: 'unknown-category', categoryId: 'quizzes'}, {kind: 'invalid-points-possible', categoryId: 'homework'}]}", () => {
      const quiz = entered(85, { categoryId: "quizzes" });
      const invalid = entered(85, { pointsPossible: 0 });
      expect(computeGrade([quiz, invalid], config)).toEqual({
        gradePerCategory: { homework: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [
          { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
          {
            scoreId: invalid.id,
            kind: "invalid-points-possible",
            categoryId: "homework",
          },
        ],
      });
    });

    it("weights {homework: 30, quizzes: 20, tests: 50}, no scores -> {gradePerCategory: {homework: null, quizzes: null, tests: null}, weightedTotal: null, letterGrade: null, issues: []}", () => {
      expect(
        computeGrade([], {
          ...config,
          categories: {
            homework: { weight: 30, dropLowest: 0 },
            quizzes: { weight: 20, dropLowest: 0 },
            tests: { weight: 50, dropLowest: 0 },
          },
        }),
      ).toEqual({
        gradePerCategory: { homework: null, quizzes: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [],
      });
    });

    it("quizzes 75/0 -> {gradePerCategory: {homework: null, tests: null}, weightedTotal: null, letterGrade: null, issues: [{kind: 'unknown-category', categoryId: 'quizzes'}]} (one issue per score: unknown-category wins over invalid-points-possible)", () => {
      const quiz = entered(75, { pointsPossible: 0, categoryId: "quizzes" });
      expect(computeGrade([quiz], config)).toEqual({
        gradePerCategory: { homework: null, tests: null },
        weightedTotal: null,
        letterGrade: null,
        scoreTreatments: {},
        issues: [
          { scoreId: quiz.id, kind: "unknown-category", categoryId: "quizzes" },
        ],
      });
    });
  });

  describe("weighted total", () => {
    it("homework 100, homework dropped -> {gradePerCategory: {homework: 100, tests: null}, weightedTotal: 100, letterGrade: 'A+', issues: []}", () => {
      const homework = entered(100);
      const result = computeGrade([homework, dropped()], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 100, tests: null },
        weightedTotal: 100,
        letterGrade: "A+",
        scoreTreatments: { [homework.id]: "counted" },
        issues: [],
      });
    });

    it("homework 80, tests 90 -> {gradePerCategory: {homework: 80, tests: 90}, weightedTotal: 85, letterGrade: 'B', issues: []}", () => {
      const homework = entered(80);
      const test = entered(90, { categoryId: "tests" });
      const result = computeGrade([homework, test], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 80, tests: 90 },
        weightedTotal: 85,
        letterGrade: "B",
        scoreTreatments: { [homework.id]: "counted", [test.id]: "counted" },
        issues: [],
      });
    });

    it("empty category skipped: weights {participation: 30, homework: 20, quizzes: 20, tests: 30}, participation 100, homework 80, quizzes 90, no tests -> weightedTotal 91 (6400 / 70 = 91.43), letterGrade 'A-'", () => {
      const participation = entered(100, { categoryId: "participation" });
      const homework = entered(80);
      const quiz = entered(90, { categoryId: "quizzes" });
      const result = computeGrade([participation, homework, quiz], {
        ...config,
        categories: {
          participation: { weight: 30, dropLowest: 0 },
          homework: { weight: 20, dropLowest: 0 },
          quizzes: { weight: 20, dropLowest: 0 },
          tests: { weight: 30, dropLowest: 0 },
        },
      });
      expect(result).toEqual({
        gradePerCategory: {
          participation: 100,
          homework: 80,
          quizzes: 90,
          tests: null,
        },
        weightedTotal: 91,
        letterGrade: "A-",
        scoreTreatments: {
          [participation.id]: "counted",
          [homework.id]: "counted",
          [quiz.id]: "counted",
        },
        issues: [],
      });
    });

    it("weights not adding up to 100: weights {homework: 1, tests: 1}, homework 80, tests 90 -> weightedTotal 85, letterGrade 'B'", () => {
      const result = computeGrade(
        [entered(80), entered(90, { categoryId: "tests" })],
        {
          ...config,
          categories: {
            homework: { weight: 1, dropLowest: 0 },
            tests: { weight: 1, dropLowest: 0 },
          },
        },
      );
      expect(result.weightedTotal).toBe(85);
      expect(result.letterGrade).toBe("B");
    });

    it("weights {homework: 1, tests: 2}; homework: excused, missing, dropped 85, 90, 100; tests: not-entered, dropped 37, 72 -> {gradePerCategory: {homework: 63.33 (190 / 3), tests: 72}, weightedTotal: 69 (207.33 / 3 = 69.11), letterGrade: 'D', issues: []}", () => {
      const result = computeGrade(
        [
          excused(),
          missing(),
          dropped(85),
          entered(90),
          entered(100),
          notEntered({ categoryId: "tests" }),
          dropped(37, { categoryId: "tests" }),
          entered(72, { categoryId: "tests" }),
        ],
        {
          ...config,
          categories: {
            homework: { weight: 1, dropLowest: 0 },
            tests: { weight: 2, dropLowest: 0 },
          },
        },
      );
      expect(result.gradePerCategory.homework).toBeCloseTo(190 / 3, 10);
      expect(result.gradePerCategory.tests).toBe(72);
      expect(result.weightedTotal).toBe(69);
      expect(result.letterGrade).toBe("D");
      expect(result.issues).toEqual([]);
    });

    it("7th grade spreadsheet row: weights {participation: 40, homework: 20, quizzes: 15, tests: 25}, participation 94, homework 89.6, quizzes 80, tests 100 -> weightedTotal 93 (92.52 rounded), letterGrade 'A' (the spreadsheet showed A- because it didn't round)", () => {
      const result = computeGrade(
        [
          entered(94, { categoryId: "participation" }),
          entered(89.6),
          entered(80, { categoryId: "quizzes" }),
          entered(100, { categoryId: "tests" }),
        ],
        {
          ...config,
          categories: {
            participation: { weight: 40, dropLowest: 0 },
            homework: { weight: 20, dropLowest: 0 },
            quizzes: { weight: 15, dropLowest: 0 },
            tests: { weight: 25, dropLowest: 0 },
          },
        },
      );
      expect(result.weightedTotal).toBe(93);
      expect(result.letterGrade).toBe("A");
    });

    it("extra credit: homework 104, tests 96.1 -> weightedTotal 100 (100.05 rounded), letterGrade 'A+'", () => {
      const result = computeGrade(
        [entered(104), entered(96.1, { categoryId: "tests" })],
        config,
      );
      expect(result.weightedTotal).toBe(100);
      expect(result.letterGrade).toBe("A+");
    });
  });

  describe("rounding", () => {
    it("homework 89.5 -> weightedTotal 90, letterGrade 'A-'", () => {
      const result = computeGrade([entered(89.5)], config);
      expect(result.weightedTotal).toBe(90);
      expect(result.letterGrade).toBe("A-");
    });

    it("homework 89.4 -> weightedTotal 89, letterGrade 'B+'", () => {
      const result = computeGrade([entered(89.4)], config);
      expect(result.weightedTotal).toBe(89);
      expect(result.letterGrade).toBe("B+");
    });

    it("decimalPlaces 1: homework 89.96 -> weightedTotal 90, letterGrade 'A-'", () => {
      const result = computeGrade([entered(89.96)], {
        ...config,
        decimalPlaces: 1,
      });
      expect(result.weightedTotal).toBe(90);
      expect(result.letterGrade).toBe("A-");
    });

    it("decimalPlaces 1: homework 89.94 -> weightedTotal 89.9, letterGrade 'B+'", () => {
      const result = computeGrade([entered(89.94)], {
        ...config,
        decimalPlaces: 1,
      });
      expect(result.weightedTotal).toBe(89.9);
      expect(result.letterGrade).toBe("B+");
    });

    it("decimalPlaces 2: homework 90, 85, 85 -> weightedTotal 86.67, letterGrade 'B'", () => {
      const result = computeGrade([entered(90), entered(85), entered(85)], {
        ...config,
        decimalPlaces: 2,
      });
      expect(result.weightedTotal).toBe(86.67);
      expect(result.letterGrade).toBe("B");
    });

    it("category scores are not rounded: homework 90, 85, 85 -> gradePerCategory.homework is 260 / 3, not 86.67", () => {
      const result = computeGrade([entered(90), entered(85), entered(85)], {
        ...config,
        decimalPlaces: 2,
      });
      expect(result.gradePerCategory.homework).toBeCloseTo(260 / 3, 10);
    });
  });

  describe("letter grade", () => {
    it("homework 90 -> letterGrade 'A-' (minimum is inclusive)", () => {
      expect(computeGrade([entered(90)], config).letterGrade).toBe("A-");
    });

    it("homework 0 -> letterGrade 'F'", () => {
      expect(computeGrade([entered(0)], config).letterGrade).toBe("F");
    });

    it("homework 0, tests 0 -> weightedTotal 0, letterGrade 'F' (a total of 0 is not 'no total')", () => {
      const result = computeGrade(
        [entered(0), entered(0, { categoryId: "tests" })],
        config,
      );
      expect(result.weightedTotal).toBe(0);
      expect(result.letterGrade).toBe("F");
    });

    it("homework 100, scale rows in shuffled order -> letterGrade 'A+'", () => {
      const shuffled = [
        { letter: "C-", minPercent: 70 },
        { letter: "A", minPercent: 93 },
        { letter: "F", minPercent: 0 },
        { letter: "A+", minPercent: 97 },
        { letter: "B", minPercent: 83 },
        { letter: "A-", minPercent: 90 },
      ];
      expect(
        computeGrade([entered(100)], { ...config, scale: shuffled })
          .letterGrade,
      ).toBe("A+");
    });
  });

  // Only the better of two attempts counts; bestAttempt itself is tested on its own.
  describe("retakes", () => {
    it("hw1 60, hw1 retake 90 -> {gradePerCategory: {homework: 90, tests: null}, weightedTotal: 90, letterGrade: 'A-', issues: []}", () => {
      const hw1 = entered(60, { assignmentId: "hw1" });
      const hw1Retake = entered(90, { assignmentId: "hw1", attempt: 2 });
      const result = computeGrade([hw1, hw1Retake], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 90, tests: null },
        weightedTotal: 90,
        letterGrade: "A-",
        scoreTreatments: {
          [hw1.id]: "lower-attempt",
          [hw1Retake.id]: "counted",
        },
        issues: [],
      });
    });

    it("hw1 90, hw1 retake 60 -> gradePerCategory.homework 90 (a lower retake is ignored)", () => {
      const hw1 = entered(90, { assignmentId: "hw1" });
      const hw1Retake = entered(60, { assignmentId: "hw1", attempt: 2 });
      const result = computeGrade([hw1, hw1Retake], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 90, tests: null },
        weightedTotal: 90,
        letterGrade: "A-",
        scoreTreatments: {
          [hw1.id]: "counted",
          [hw1Retake.id]: "lower-attempt",
        },
        issues: [],
      });
    });

    it("hw1 60, hw1 retake 90, hw2 70 -> gradePerCategory.homework 80 (the retake replaces attempt 1; it is not averaged in as a third score)", () => {
      const hw1 = entered(60, { assignmentId: "hw1" });
      const hw1Retake = entered(90, { assignmentId: "hw1", attempt: 2 });
      const hw2 = entered(70);
      const result = computeGrade([hw1, hw1Retake, hw2], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 80, tests: null },
        weightedTotal: 80,
        letterGrade: "B-",
        scoreTreatments: {
          [hw1.id]: "lower-attempt",
          [hw1Retake.id]: "counted",
          [hw2.id]: "counted",
        },
        issues: [],
      });
    });

    it("hw1 excused, hw1 retake 80 -> gradePerCategory.homework 80 (an excused attempt is removed first, so the retake counts on its own)", () => {
      const hw1Retake = entered(80, { assignmentId: "hw1", attempt: 2 });
      const result = computeGrade(
        [excused({ assignmentId: "hw1" }), hw1Retake],
        config,
      );
      expect(result).toEqual({
        gradePerCategory: { homework: 80, tests: null },
        weightedTotal: 80,
        letterGrade: "B-",
        scoreTreatments: { [hw1Retake.id]: "counted" },
        issues: [],
      });
    });

    it("hw1 dropped 95, hw1 retake 70 -> gradePerCategory.homework 70 (a dropped attempt is removed before attempts are compared)", () => {
      const hw1Retake = entered(70, { assignmentId: "hw1", attempt: 2 });
      const result = computeGrade(
        [dropped(95, { assignmentId: "hw1" }), hw1Retake],
        config,
      );
      expect(result).toEqual({
        gradePerCategory: { homework: 70, tests: null },
        weightedTotal: 70,
        letterGrade: "C-",
        scoreTreatments: { [hw1Retake.id]: "counted" },
        issues: [],
      });
    });

    it("hw1 missing, hw1 retake 75 -> gradePerCategory.homework 75", () => {
      const hw1 = missing({ assignmentId: "hw1" });
      const hw1Retake = entered(75, { assignmentId: "hw1", attempt: 2 });
      const result = computeGrade([hw1, hw1Retake], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 75, tests: null },
        weightedTotal: 75,
        letterGrade: "C",
        scoreTreatments: {
          [hw1.id]: "lower-attempt",
          [hw1Retake.id]: "counted",
        },
        issues: [],
      });
    });

    it("hw1 85/0, hw1 retake 70 -> gradePerCategory.homework 70, issues: [invalid-points-possible homework] (an invalid attempt is removed first)", () => {
      const hw1 = entered(85, { assignmentId: "hw1", pointsPossible: 0 });
      const hw1Retake = entered(70, { assignmentId: "hw1", attempt: 2 });
      const result = computeGrade([hw1, hw1Retake], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 70, tests: null },
        weightedTotal: 70,
        letterGrade: "C-",
        scoreTreatments: { [hw1Retake.id]: "counted" },
        issues: [
          {
            scoreId: hw1.id,
            kind: "invalid-points-possible",
            categoryId: "homework",
          },
        ],
      });
    });

    it("hw1 60, tests hw1 retake 90 (same assignmentId, different category) -> {homework: 60, tests: 90} (attempts are only compared within a category)", () => {
      const homework = entered(60, { assignmentId: "hw1" });
      const test = entered(90, {
        assignmentId: "hw1",
        attempt: 2,
        categoryId: "tests",
      });
      const result = computeGrade([homework, test], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 60, tests: 90 },
        weightedTotal: 75,
        letterGrade: "C",
        scoreTreatments: { [homework.id]: "counted", [test.id]: "counted" },
        issues: [],
      });
    });

    it("hw1 80, hw1 90 (both attempt 1) -> gradePerCategory.homework 80, issues: [duplicate-attempt hw1 attempt 1] (the first copy counts; the duplicate has an issue, not a treatment)", () => {
      const first = entered(80, { assignmentId: "hw1" });
      const duplicate = entered(90, { assignmentId: "hw1" });
      const result = computeGrade([first, duplicate], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 80, tests: null },
        weightedTotal: 80,
        letterGrade: "B-",
        scoreTreatments: { [first.id]: "counted" },
        issues: [
          {
            scoreId: duplicate.id,
            kind: "duplicate-attempt",
            categoryId: "homework",
            assignmentId: "hw1",
            attempt: 1,
          },
        ],
      });
    });

    it("weights {homework: 50, tests: 50}; hw1 60, hw1 retake 100, test1 80 -> weightedTotal 90, letterGrade 'A-' (the retake flows through to the total)", () => {
      const hw1 = entered(60, { assignmentId: "hw1" });
      const hw1Retake = entered(100, { assignmentId: "hw1", attempt: 2 });
      const test1 = entered(80, { assignmentId: "test1", categoryId: "tests" });
      const result = computeGrade([hw1, hw1Retake, test1], config);
      expect(result).toEqual({
        gradePerCategory: { homework: 100, tests: 80 },
        weightedTotal: 90,
        letterGrade: "A-",
        scoreTreatments: {
          [hw1.id]: "lower-attempt",
          [hw1Retake.id]: "counted",
          [test1.id]: "counted",
        },
        issues: [],
      });
    });
  });

  // Each category drops its own lowest scores; dropLowest itself is tested on its own.
  describe("drop lowest", () => {
    const dropOneHomework: Config = {
      ...config,
      categories: {
        homework: { weight: 50, dropLowest: 1 },
        tests: { weight: 50, dropLowest: 0 },
      },
    };

    it("homework dropLowest 1; homework 60, 80, 100 -> {gradePerCategory: {homework: 90, tests: null}, weightedTotal: 90, letterGrade: 'A-', issues: []}", () => {
      const hw1 = entered(60);
      const hw2 = entered(80);
      const hw3 = entered(100);
      const result = computeGrade([hw1, hw2, hw3], dropOneHomework);
      expect(result).toEqual({
        gradePerCategory: { homework: 90, tests: null },
        weightedTotal: 90,
        letterGrade: "A-",
        scoreTreatments: {
          [hw1.id]: "dropped-lowest",
          [hw2.id]: "counted",
          [hw3.id]: "counted",
        },
        issues: [],
      });
    });

    it("homework dropLowest 1, tests dropLowest 0; homework 60, 100; tests 60, 100 -> {homework: 100, tests: 80}, weightedTotal 90 (each category uses its own setting)", () => {
      const hw1 = entered(60);
      const hw2 = entered(100);
      const test1 = entered(60, { categoryId: "tests" });
      const test2 = entered(100, { categoryId: "tests" });
      const result = computeGrade([hw1, hw2, test1, test2], dropOneHomework);
      expect(result).toEqual({
        gradePerCategory: { homework: 100, tests: 80 },
        weightedTotal: 90,
        letterGrade: "A-",
        scoreTreatments: {
          [hw1.id]: "dropped-lowest",
          [hw2.id]: "counted",
          [test1.id]: "counted",
          [test2.id]: "counted",
        },
        issues: [],
      });
    });

    it("homework dropLowest 1; homework 90, missing -> gradePerCategory.homework 90 (a missing score can be dropped)", () => {
      const hw1 = entered(90);
      const hw2 = missing();
      const result = computeGrade([hw1, hw2], dropOneHomework);
      expect(result.gradePerCategory.homework).toBe(90);
      expect(result.scoreTreatments).toEqual({
        [hw1.id]: "counted",
        [hw2.id]: "dropped-lowest",
      });
    });

    it("homework dropLowest 1; homework 90, 70, excused -> gradePerCategory.homework 90 (an excused score does not use up the drop)", () => {
      const hw1 = entered(90);
      const hw2 = entered(70);
      const result = computeGrade([hw1, hw2, excused()], dropOneHomework);
      expect(result.gradePerCategory.homework).toBe(90);
      expect(result.scoreTreatments).toEqual({
        [hw1.id]: "counted",
        [hw2.id]: "dropped-lowest",
      });
    });

    it("homework dropLowest 2; homework 70 -> gradePerCategory.homework 70 (the only score is kept)", () => {
      const homework = entered(70);
      const result = computeGrade([homework], {
        ...config,
        categories: {
          homework: { weight: 50, dropLowest: 2 },
          tests: { weight: 50, dropLowest: 0 },
        },
      });
      expect(result.gradePerCategory.homework).toBe(70);
      expect(result.scoreTreatments).toEqual({ [homework.id]: "counted" });
    });

    it("homework dropLowest 1; hw1 40, hw1 retake 60, hw2 50 -> gradePerCategory.homework 60 (the better attempt is chosen before the lowest is dropped)", () => {
      const hw1 = entered(40, { assignmentId: "hw1" });
      const hw1Retake = entered(60, { assignmentId: "hw1", attempt: 2 });
      const hw2 = entered(50, { assignmentId: "hw2" });
      const result = computeGrade([hw1, hw1Retake, hw2], dropOneHomework);
      expect(result.gradePerCategory.homework).toBe(60);
      expect(result.scoreTreatments).toEqual({
        [hw1.id]: "lower-attempt",
        [hw1Retake.id]: "counted",
        [hw2.id]: "dropped-lowest",
      });
    });
  });
});
