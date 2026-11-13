import { describe, expect, it } from "vitest";
import { dropLowest } from "../src/dropLowest";
import { entered, late, missing } from "./helpers";

// Input is one category's counted scores, after bestAttempt. Unless a test says
// otherwise, every score is out of 100 and dated 2026-09-01. N is a whole
// number of 0 or more (checked when the category is saved).
describe("dropLowest", () => {
  describe("how many to drop", () => {
    it("no scores, N=1 -> []", () => {
      expect(dropLowest([], 1)).toEqual([]);
    });

    it("hw1 80, hw2 60, N=0 -> [hw1 80, hw2 60] unchanged", () => {
      const input = [
        entered(80, { assignmentId: "hw1" }),
        entered(60, { assignmentId: "hw2" }),
      ];
      expect(dropLowest(input, 0)).toEqual(input);
    });

    it("hw1 80, hw2 60, hw3 90, N=1 -> [hw1 80, hw3 90]", () => {
      const hw1 = entered(80, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      expect(dropLowest([hw1, hw2, hw3], 1)).toEqual([hw1, hw3]);
    });

    it("hw1 80, hw2 60, hw3 90, hw4 70, N=2 -> [hw1 80, hw3 90]", () => {
      const hw1 = entered(80, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      const hw4 = entered(70, { assignmentId: "hw4" });
      expect(dropLowest([hw1, hw2, hw3, hw4], 2)).toEqual([hw1, hw3]);
    });
  });

  // At most count - 1 scores are dropped, so at least one score always counts.
  describe("fewer scores than N + 1", () => {
    it("hw1 60, N=1 -> [hw1 60] (the only score is kept)", () => {
      const hw1 = entered(60, { assignmentId: "hw1" });
      expect(dropLowest([hw1], 1)).toEqual([hw1]);
    });

    it("hw1 80, hw2 60, hw3 90, N=2 -> [hw3 90] (N = count - 1: only the highest is kept)", () => {
      const hw1 = entered(80, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      expect(dropLowest([hw1, hw2, hw3], 2)).toEqual([hw3]);
    });

    it("hw1 80, hw2 60, hw3 90, N=3 -> [hw3 90] (N = count: the highest is still kept)", () => {
      const hw1 = entered(80, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      expect(dropLowest([hw1, hw2, hw3], 3)).toEqual([hw3]);
    });

    it("hw1 80, hw2 60, hw3 90, N=10 -> [hw3 90] (N > count: the highest is still kept)", () => {
      const hw1 = entered(80, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      expect(dropLowest([hw1, hw2, hw3], 10)).toEqual([hw3]);
    });
  });

  // Scores are compared as percentages, so different pointsPossible are fair.
  describe("which score is lowest", () => {
    it("hw1 17/20 (85%), hw2 80/100 (80%), N=1 -> [hw1 17/20] (fewer points, but a higher percentage)", () => {
      const hw1 = entered(17, { assignmentId: "hw1", pointsPossible: 20 });
      const hw2 = entered(80, { assignmentId: "hw2" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw1]);
    });

    it("hw1 missing, hw2 60, N=1 -> [hw2 60] (missing counts as 0)", () => {
      const hw1 = missing({ assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw2]);
    });

    it("hw1 late 50, hw2 60, N=1 -> [hw2 60] (a late score is compared like any other)", () => {
      const hw1 = late(50, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw2]);
    });

    it("extra credit: hw1 104, hw2 95, N=1 -> [hw1 104]", () => {
      const hw1 = entered(104, { assignmentId: "hw1" });
      const hw2 = entered(95, { assignmentId: "hw2" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw1]);
    });
  });

  // Of two equal percentages, the older score (by date) is dropped. On the
  // same date, the lower assignmentId is dropped, so the result never depends
  // on input order.
  describe("ties", () => {
    it("hw1 70 (Sep 1), hw2 70 (Sep 8), hw3 90, N=1 -> [hw2 70, hw3 90] (the older is dropped)", () => {
      const hw1 = entered(70, { assignmentId: "hw1", date: "2026-09-01" });
      const hw2 = entered(70, { assignmentId: "hw2", date: "2026-09-08" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      expect(dropLowest([hw1, hw2, hw3], 1)).toEqual([hw2, hw3]);
    });

    it("hw2 70 (Sep 8) listed before hw1 70 (Sep 1), N=1 -> [hw2 70] (the older is dropped, whatever the order)", () => {
      const hw1 = entered(70, { assignmentId: "hw1", date: "2026-09-01" });
      const hw2 = entered(70, { assignmentId: "hw2", date: "2026-09-08" });
      expect(dropLowest([hw2, hw1], 1)).toEqual([hw2]);
    });

    it("hw1 18/20 (90%, Sep 1), hw2 90/100 (90%, Sep 8), N=1 -> [hw2 90/100] (equal percentages are a tie)", () => {
      const hw1 = entered(18, {
        assignmentId: "hw1",
        pointsPossible: 20,
        date: "2026-09-01",
      });
      const hw2 = entered(90, { assignmentId: "hw2", date: "2026-09-08" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw2]);
    });

    it("hw1 0 (Sep 8), hw2 missing (Sep 1), N=1 -> [hw1 0] (a 0 and a missing are a tie)", () => {
      const hw1 = entered(0, { assignmentId: "hw1", date: "2026-09-08" });
      const hw2 = missing({ assignmentId: "hw2", date: "2026-09-01" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw1]);
    });

    it("hw2 70, hw1 70 (same date), N=1 -> [hw2 70] (the lower assignmentId is dropped)", () => {
      const hw1 = entered(70, { assignmentId: "hw1" });
      const hw2 = entered(70, { assignmentId: "hw2" });
      expect(dropLowest([hw2, hw1], 1)).toEqual([hw2]);
    });

    it("hw1 70, hw2 70 (same date), N=1 -> [hw2 70] (the lower assignmentId is dropped, whatever the order)", () => {
      const hw1 = entered(70, { assignmentId: "hw1" });
      const hw2 = entered(70, { assignmentId: "hw2" });
      expect(dropLowest([hw1, hw2], 1)).toEqual([hw2]);
    });

    it("hw1 70, hw2 70, hw3 90, N=2 -> [hw3 90] (both tied scores are dropped)", () => {
      const hw1 = entered(70, { assignmentId: "hw1" });
      const hw2 = entered(70, { assignmentId: "hw2" });
      const hw3 = entered(90, { assignmentId: "hw3" });
      expect(dropLowest([hw1, hw2, hw3], 2)).toEqual([hw3]);
    });

    it("hw1 90 (Sep 1), hw2 90 (Sep 8), N=5 -> [hw2 90] (when only one is kept, it is the newer one)", () => {
      const hw1 = entered(90, { assignmentId: "hw1", date: "2026-09-01" });
      const hw2 = entered(90, { assignmentId: "hw2", date: "2026-09-08" });
      expect(dropLowest([hw1, hw2], 5)).toEqual([hw2]);
    });
  });

  describe("output", () => {
    it("hw1 90, hw2 70, hw3 60, hw4 80, N=1 -> [hw1 90, hw2 70, hw4 80] (kept scores stay in input order, not sorted)", () => {
      const hw1 = entered(90, { assignmentId: "hw1" });
      const hw2 = entered(70, { assignmentId: "hw2" });
      const hw3 = entered(60, { assignmentId: "hw3" });
      const hw4 = entered(80, { assignmentId: "hw4" });
      expect(dropLowest([hw1, hw2, hw3, hw4], 1)).toEqual([hw1, hw2, hw4]);
    });

    it("does not change the input array", () => {
      const hw1 = entered(90, { assignmentId: "hw1" });
      const hw2 = entered(60, { assignmentId: "hw2" });
      const hw3 = entered(80, { assignmentId: "hw3" });
      const input = [hw1, hw2, hw3];
      dropLowest(input, 1);
      expect(input).toEqual([hw1, hw2, hw3]);
    });
  });
});
