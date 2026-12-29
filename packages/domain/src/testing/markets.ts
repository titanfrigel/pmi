import type { Market } from "../assignment/market.ts";
import { createRandom, shuffle } from "./random.ts";

type MarketRows = {
  wishes: Record<string, string[]>;
  rankings: Record<string, string[]>;
  seats: Record<string, number>;
};

export function market({ wishes, rankings, seats }: MarketRows): Market {
  return {
    wishes: new Map(Object.entries(wishes)),
    rankings: new Map(Object.entries(rankings)),
    seats: new Map(Object.entries(seats)),
  };
}

/** Small enough to check by hand; the two algorithms disagree on it. */
export const referenceMarket = market({
  wishes: { s1: ["X"], s2: ["X", "Y"], s3: ["Y", "Z"] },
  rankings: { X: ["s1", "s2"], Y: ["s2", "s3"], Z: ["s3"] },
  seats: { X: 1, Y: 1, Z: 1 },
});

/** 1 to 4 students, 1 to 3 destinations, 0 to 2 seats, and about one wish in five ineligible. */
export function randomMarket(seed: number): Market {
  const random = createRandom(seed);
  const upTo = (max: number) => Math.floor(random() * (max + 1));
  const students = ["s1", "s2", "s3", "s4"].slice(0, 1 + upTo(3));
  const destinations = ["X", "Y", "Z"].slice(0, 1 + upTo(2));
  const wishes = new Map(
    students.map((id) => [id, shuffle(destinations, random).slice(0, upTo(destinations.length))]),
  );
  const rankings = new Map(
    destinations.map((id) => {
      const eligible = students.filter((one) => wishes.get(one)?.includes(id) && random() > 0.2);
      return [id, shuffle(eligible, random)];
    }),
  );
  return { wishes, rankings, seats: new Map(destinations.map((id) => [id, upTo(2)])) };
}
