import { describe, expect, it } from "vitest";
import { hasValidPointsPossible, isCounted, percentOf } from "../src/score";
import {
  dropped,
  entered,
  excused,
  late,
  missing,
  notEntered,
} from "./helpers";

describe("percentOf", () => {
  // Points divided by points possible, as a percentage.s
  describe("entered and late scores", () => {
    it("85/100 -> 85", () => {
      expect(percentOf(entered(85))).toBe(85);
    });

    it("18/20 -> 90", () => {
      expect(percentOf(entered(18, { pointsPossible: 20 }))).toBe(90);
    });

    it("4/5 -> 80", () => {
      expect(percentOf(entered(4, { pointsPossible: 5 }))).toBe(80);
    });

    it("1/3 -> 33.33 (100 / 3, not rounded)", () => {
      expect(percentOf(entered(1, { pointsPossible: 3 }))).toBeCloseTo(
        100 / 3,
        10,
      );
    });

    it("0/100 -> 0", () => {
      expect(percentOf(entered(0))).toBe(0);
    });

    it("extra credit: 104/100 -> 104", () => {
      expect(percentOf(entered(104))).toBe(104);
    });

    it("late 7/10 -> 70 (a late score is a percentage like any other)", () => {
      expect(percentOf(late(7, { pointsPossible: 10 }))).toBe(70);
    });
  });

  // Missing counts as 0, whatever the points possible.
  describe("missing scores", () => {
    it("missing out of 100 -> 0", () => {
      expect(percentOf(missing())).toBe(0);
    });

    it("missing out of 20 -> 0", () => {
      expect(percentOf(missing({ pointsPossible: 20 }))).toBe(0);
    });
  });
});

describe("hasValidPointsPossible", () => {
  // Points possible must be greater than 0.
  it("100 -> true", () => {
    expect(hasValidPointsPossible(entered(85))).toBe(true);
  });

  it("0.5 -> true (any positive number is valid)", () => {
    expect(hasValidPointsPossible(entered(0.5, { pointsPossible: 0.5 }))).toBe(
      true,
    );
  });

  it("0 -> false", () => {
    expect(hasValidPointsPossible(entered(5, { pointsPossible: 0 }))).toBe(
      false,
    );
  });

  it("-10 -> false", () => {
    expect(hasValidPointsPossible(entered(5, { pointsPossible: -10 }))).toBe(
      false,
    );
  });

  it("excused out of 0 -> false (checked for every status)", () => {
    expect(hasValidPointsPossible(excused({ pointsPossible: 0 }))).toBe(false);
  });
});

describe("isCounted", () => {
  // Entered, late and missing scores count toward the grade.
  describe("counted statuses", () => {
    it("entered 85 -> true", () => {
      expect(isCounted(entered(85))).toBe(true);
    });

    it("late 70 -> true", () => {
      expect(isCounted(late(70))).toBe(true);
    });

    it("missing -> true (counts as 0)", () => {
      expect(isCounted(missing())).toBe(true);
    });

    it("entered 0 -> true (a score of 0 still counts)", () => {
      expect(isCounted(entered(0))).toBe(true);
    });
  });

  // Dropped, excused and not-entered scores are left out.
  describe("statuses that are left out", () => {
    it("dropped 45 -> false", () => {
      expect(isCounted(dropped(45))).toBe(false);
    });

    it("dropped with no points -> false", () => {
      expect(isCounted(dropped())).toBe(false);
    });

    it("excused -> false", () => {
      expect(isCounted(excused())).toBe(false);
    });

    it("not-entered -> false", () => {
      expect(isCounted(notEntered())).toBe(false);
    });
  });

  // A counted status with pointsPossible of 0 or less is left out too.
  describe("invalid points possible", () => {
    it("entered 85/0 -> false", () => {
      expect(isCounted(entered(85, { pointsPossible: 0 }))).toBe(false);
    });

    it("late 70/-10 -> false", () => {
      expect(isCounted(late(70, { pointsPossible: -10 }))).toBe(false);
    });

    it("missing out of 0 -> false", () => {
      expect(isCounted(missing({ pointsPossible: 0 }))).toBe(false);
    });
  });
});
