import { describe, expect, it } from "vitest";
import { stableMatchings } from "../testing/exhaustive.ts";
import { market, randomMarket, referenceMarket } from "../testing/markets.ts";
import { galeShapley } from "./gale-shapley.ts";
import type { Market, Matching } from "./market.ts";
import { findBlockingPairs } from "./stability.ts";

const seeds = Array.from({ length: 300 }, (_, index) => index + 1);

/** 0 for the first wish; unassigned comes after every wish. */
function position({ wishes }: Market, matching: Matching, student: string): number {
  const obtained = matching.get(student);
  const own = wishes.get(student) ?? [];
  return obtained ? own.indexOf(obtained) : own.length;
}

describe("galeShapley", () => {
  it("lets a destination replace a student it held with a better one", () => {
    const matching = galeShapley(referenceMarket);
    expect(Object.fromEntries(matching)).toEqual({ s1: "X", s2: "Y", s3: "Z" });
    expect(findBlockingPairs(referenceMarket, matching)).toEqual([]);
  });

  it("is stable and gives every student their best stable wish on random markets", () => {
    for (const seed of seeds) {
      const random = randomMarket(seed);
      const matching = galeShapley(random);
      const stable = stableMatchings(random);
      expect(stable, `seed ${seed}`).toContainEqual(matching);
      for (const other of stable) {
        for (const student of random.wishes.keys()) {
          expect(position(random, matching, student), `seed ${seed}`).toBeLessThanOrEqual(
            position(random, other, student),
          );
        }
      }
    }
  });

  it("does not depend on the order of the students", () => {
    for (const seed of seeds) {
      const random = randomMarket(seed);
      const reversed = { ...random, wishes: new Map([...random.wishes].reverse()) };
      expect(galeShapley(reversed), `seed ${seed}`).toEqual(galeShapley(random));
    }
  });

  it("admits the best up to the seats, and nobody without seats", () => {
    const matching = galeShapley(
      market({
        wishes: { s1: ["X"], s2: ["X"], s3: ["X"], s4: ["Y"] },
        rankings: { X: ["s3", "s1", "s2"], Y: ["s4"] },
        seats: { X: 2, Y: 0 },
      }),
    );
    expect(Object.fromEntries(matching)).toEqual({ s1: "X", s2: null, s3: "X", s4: null });
  });
});
