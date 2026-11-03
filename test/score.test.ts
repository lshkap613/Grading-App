import { describe, expect, it } from "vitest";
import { hasValidPointsPossible, percentOf } from "../src/score";
import { entered, excused, late, missing } from "./helpers";

describe("percentOf", () => {
  // Points divided by points possible, as a percentage.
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
