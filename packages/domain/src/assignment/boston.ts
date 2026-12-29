import type { Market, Matching } from "./market.ts";

/**
 * Boston (immediate acceptance). In round k every unassigned student applies to their k-th wish;
 * destinations admit by rank within the seats left, for good. An ineligible wish uses up its round.
 */
export function boston({ wishes, rankings, seats }: Market): Matching {
  const matching = new Map<string, string | null>([...wishes.keys()].map((id) => [id, null]));
  const seatsLeft = new Map(seats);
  const rounds = Math.max(0, ...[...wishes.values()].map((own) => own.length));

  for (let round = 0; round < rounds; round++) {
    // Each applicant has one wish per round, so the order of the destinations does not matter.
    for (const [destination, ranking] of rankings) {
      let left = seatsLeft.get(destination) ?? 0;
      for (const student of ranking) {
        if (left === 0) break;
        if (matching.get(student) !== null) continue;
        if (wishes.get(student)?.[round] !== destination) continue;
        matching.set(student, destination);
        left--;
      }
      seatsLeft.set(destination, left);
    }
  }
  return matching;
}
