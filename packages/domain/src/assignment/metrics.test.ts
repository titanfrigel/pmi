import { describe, expect, it } from "vitest";
import { referenceMarket } from "../testing/markets.ts";
import { boston } from "./boston.ts";
import { galeShapley } from "./gale-shapley.ts";
import { countMetrics, deriveRates } from "./metrics.ts";

describe("countMetrics", () => {
  it("counts the Gale-Shapley result on the reference market", () => {
    expect(countMetrics(referenceMarket, galeShapley(referenceMarket))).toEqual({
      students: 3,
      firstWish: 1,
      unassigned: 0,
      wishRankSum: 5,
      blockingPairs: 0,
    });
  });

  it("counts the Boston result on the reference market", () => {
    expect(countMetrics(referenceMarket, boston(referenceMarket))).toEqual({
      students: 3,
      firstWish: 2,
      unassigned: 1,
      wishRankSum: 2,
      blockingPairs: 1,
    });
  });
});

describe("deriveRates", () => {
  it("averages the rank over assigned students only", () => {
    const metrics = { students: 4, firstWish: 1, unassigned: 2, wishRankSum: 3, blockingPairs: 0 };
    expect(deriveRates(metrics)).toEqual({
      firstWishRate: 0.25,
      unassignedRate: 0.5,
      meanRank: 1.5,
    });
  });

  it("has no mean rank when nobody is assigned", () => {
    const metrics = { students: 2, firstWish: 0, unassigned: 2, wishRankSum: 0, blockingPairs: 0 };
    expect(deriveRates(metrics).meanRank).toBeNull();
  });
});
