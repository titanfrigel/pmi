import type { Market, Matching } from "./market.ts";
import { findBlockingPairs } from "./stability.ts";

/** Counts, so that stored results hold no rounded rates. `wishRankSum` adds ranks starting at 1. */
export type RunMetrics = {
  students: number;
  firstWish: number;
  unassigned: number;
  wishRankSum: number;
  blockingPairs: number;
};

export function countMetrics(market: Market, matching: Matching): RunMetrics {
  let firstWish = 0;
  let unassigned = 0;
  let wishRankSum = 0;
  for (const [student, wishes] of market.wishes) {
    const obtained = matching.get(student) ?? null;
    if (obtained === null) {
      unassigned++;
      continue;
    }
    const wishRank = wishes.indexOf(obtained) + 1;
    if (wishRank === 1) firstWish++;
    wishRankSum += wishRank;
  }
  return {
    students: market.wishes.size,
    firstWish,
    unassigned,
    wishRankSum,
    blockingPairs: findBlockingPairs(market, matching).length,
  };
}

/** Rates are over all students; the mean rank is over assigned students, if any. */
export function deriveRates(metrics: RunMetrics): {
  firstWishRate: number;
  unassignedRate: number;
  meanRank: number | null;
} {
  const assigned = metrics.students - metrics.unassigned;
  return {
    firstWishRate: metrics.firstWish / metrics.students,
    unassignedRate: metrics.unassigned / metrics.students,
    meanRank: assigned === 0 ? null : metrics.wishRankSum / assigned,
  };
}
