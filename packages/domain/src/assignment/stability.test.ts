import { describe, expect, it } from "vitest";
import { allMatchings, stableMatchings } from "../testing/exhaustive.ts";
import { market, randomMarket } from "../testing/markets.ts";
import { boston } from "./boston.ts";
import { galeShapley } from "./gale-shapley.ts";
import { findBlockingPairs } from "./stability.ts";

describe("findBlockingPairs", () => {
  it("reports a student left out of a destination with a free seat", () => {
    const free = market({ wishes: { s1: ["X"] }, rankings: { X: ["s1"] }, seats: { X: 1 } });
    expect(findBlockingPairs(free, new Map([["s1", null]]))).toEqual([
      { studentId: "s1", destinationId: "X" },
    ]);
  });

  it("reports a student ranked above someone admitted", () => {
    const pair = market({
      wishes: { s1: ["X", "Y"], s2: ["X"] },
      rankings: { X: ["s1", "s2"], Y: ["s1"] },
      seats: { X: 1, Y: 1 },
    });
    const matching = new Map([
      ["s1", "Y"],
      ["s2", "X"],
    ]);
    expect(findBlockingPairs(pair, matching)).toEqual([{ studentId: "s1", destinationId: "X" }]);
  });

  it("ignores destinations the student is not eligible for", () => {
    const none = market({
      wishes: { s1: ["X"], s2: ["X"] },
      rankings: { X: [] },
      seats: { X: 2 },
    });
    for (const algorithm of [galeShapley, boston]) {
      const matching = algorithm(none);
      expect([...matching.values()]).toEqual([null, null]);
      expect(findBlockingPairs(none, matching)).toEqual([]);
    }
  });

  it("agrees with an exhaustive search on random markets", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const random = randomMarket(seed);
      const stable = allMatchings(random).filter(
        (matching) => findBlockingPairs(random, matching).length === 0,
      );
      expect(stable, `seed ${seed}`).toEqual(stableMatchings(random));
    }
  });
});
