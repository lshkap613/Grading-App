/** 2 is a retake of the same assignment. */
export type AttemptNumber = 1 | 2;

/**
 * Fields every score has, whatever its status.
 * id is unique per score, including each attempt.
 * `pointsPossible` is in points, not percent. `date` is the assignment's date as
 * an ISO string ("2026-09-01"), the same on both attempts.
 */
export type ScoreBase = {
  id: string;
  assignmentId: string;
  categoryId: string;
  pointsPossible: number;
  date: string;
  attempt: AttemptNumber;
};

export type EnteredScore = ScoreBase & { status: "entered"; points: number };
export type LateScore = ScoreBase & {
  status: "late";
  points: number;
  latePenalty: number;
};

export type MissingScore = ScoreBase & { status: "missing" };

/**
 * Left out of the average. `points` is optional because a missing score can
 * be dropped too..
 */
export type DroppedScore = ScoreBase & { status: "dropped"; points?: number };

/** Left out of the average, as if the assignment did not exist for this student. */
export type ExcusedScore = ScoreBase & { status: "excused" };

/** Not graded yet. Ignored, so a teacher can enter grades gradually. */
export type NotEnteredScore = ScoreBase & { status: "not-entered" };

export type Score =
  | EnteredScore
  | LateScore
  | MissingScore
  | DroppedScore
  | ExcusedScore
  | NotEnteredScore;

export type CountedScore = EnteredScore | LateScore | MissingScore;

export type ScoreStatus = Score["status"];

export type ScaleEntry = { letter: string; minPercent: number };

export type Scale = readonly ScaleEntry[];

/** Category weight as a percentage, keyed by categoryId. */
export type Weights = Readonly<Record<string, number>>;

/** Each category's settings, keyed by categoryId. `dropLowest` is how many of the lowest scores to leave out. */
export type Categories = Readonly<
  Record<string, { weight: number; dropLowest: number }>
>;

/** Decimal places for the final total only; scores and averages are never rounded. */
export type DecimalPlaces = 0 | 1 | 2;

export type Config = {
  scale: Scale;
  categories: Categories;
  decimalPlaces: DecimalPlaces;
};

/** A score's category has no entry in `categories`. The score is left out of the result. */
export type UnknownCategoryIssue = {
  scoreId: string;
  kind: "unknown-category";
  categoryId: string;
};

/** A score has `pointsPossible` of 0 or less. The score is left out of the result. */
export type InvalidPointsPossibleValueIssue = {
  scoreId: string;
  kind: "invalid-points-possible";
  categoryId: string;
};

/** A score has a duplicate attempt for the same assignment. The score is ignored in favor of the first one. */
export type DuplicateAttemptIssue = {
  scoreId: string;
  kind: "duplicate-attempt";
  categoryId: string;
  assignmentId: string;
  attempt: AttemptNumber;
};

/** Problems the engine found but worked around. The UI decides how to word them. */
export type Issue =
  | UnknownCategoryIssue
  | InvalidPointsPossibleValueIssue
  | DuplicateAttemptIssue;

/** How a graded score was used: counted, beaten by its other attempt, or dropped as one of the lowest. */
export type ScoreTreatment = "counted" | "lower-attempt" | "dropped-lowest";

/**
 * One student's grade. A category with no counted scores is null; with none at all,
 * the total and letter are null too. The total is rounded to `decimalPlaces`.
 */
export type GradeResult = {
  gradePerCategory: Record<string, number | null>;
  weightedTotal: number | null;
  letterGrade: string | null;
  scoreTreatments: Record<string, ScoreTreatment>; // keyed by score id
  issues: Issue[];
};
