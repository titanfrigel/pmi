import { describe, expect, it } from "vitest";
import { market, randomMarket, referenceMarket } from "../testing/markets.ts";
import { boston } from "./boston.ts";
import type { Market, Matching } from "./market.ts";
import { findBlockingPairs } from "./stability.ts";

/** The definition, one application at a time: everyone's first wish, then second, and so on. */
function bostonByHand({ wishes, rankings, seats }: Market): Matching {
  const obtained = new Map<string, string | null>([...wishes.keys()].map((id) => [id, null]));
  for (const round of [0, 1, 2]) {
    const applications = [...wishes].flatMap(([student, own]) => {
      const destination = own[round];
      const position = destination ? (rankings.get(destination)?.indexOf(student) ?? -1) : -1;
      return destination && position >= 0 && obtained.get(student) === null
        ? [{ student, destination, position }]
        : [];
    });
    for (const one of applications.sort((a, b) => a.position - b.position)) {
      const taken = [...obtained.values()].filter((id) => id === one.destination).length;
      if (taken < (seats.get(one.destination) ?? 0)) obtained.set(one.student, one.destination);
    }
  }
  return obtained;
}

describe("boston", () => {
  it("follows its definition on random markets", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const random = randomMarket(seed);
      expect(boston(random), `seed ${seed}`).toEqual(bostonByHand(random));
    }
  });

  it("never takes a seat back, which can leave a blocking pair", () => {
    const matching = boston(referenceMarket);
    expect(Object.fromEntries(matching)).toEqual({ s1: "X", s2: null, s3: "Y" });
    expect(findBlockingPairs(referenceMarket, matching)).toEqual([
      { studentId: "s2", destinationId: "Y" },
    ]);
  });

  it("uses up a round on an ineligible wish", () => {
    const matching = boston(
      market({
        wishes: { s1: ["X", "Y"], s2: ["Y"] },
        rankings: { X: [], Y: ["s1", "s2"] },
        seats: { X: 1, Y: 1 },
      }),
    );
    expect(Object.fromEntries(matching)).toEqual({ s1: null, s2: "Y" });
  });

  it("fills the seats left in a later round", () => {
    const matching = boston(
      market({
        wishes: { s1: ["X"], s2: ["X", "Y"], s3: ["Y"], s4: ["X", "Y"] },
        rankings: { X: ["s1", "s2", "s4"], Y: ["s4", "s2", "s3"] },
        seats: { X: 1, Y: 2 },
      }),
    );
    expect(Object.fromEntries(matching)).toEqual({ s1: "X", s2: null, s3: "Y", s4: "Y" });
  });

  it("admits the best up to the seats, and nobody without seats", () => {
    const matching = boston(
      market({
        wishes: { s1: ["X"], s2: ["X"], s3: ["X"], s4: ["Y"] },
        rankings: { X: ["s3", "s1", "s2"], Y: ["s4"] },
        seats: { X: 2, Y: 0 },
      }),
    );
    expect(Object.fromEntries(matching)).toEqual({ s1: "X", s2: null, s3: "X", s4: null });
  });
});
