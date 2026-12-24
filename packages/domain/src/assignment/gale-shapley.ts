import type { Market, Matching } from "./market.ts";

/**
 * Student-proposing Gale-Shapley. Students apply to their best remaining wish; a destination holds
 * its best applicants up to its seats and turns the others away, who then apply to their next wish.
 */
export function galeShapley({ wishes, rankings, seats }: Market): Matching {
  const matching = new Map<string, string | null>();
  const nextWish = new Map<string, number>();
  const positions = new Map(
    [...rankings].map(([destination, ranking]) => [
      destination,
      new Map(ranking.map((student, position) => [student, position])),
    ]),
  );
  // Held students per destination, best first.
  const held = new Map<string, { student: string; position: number }[]>();

  const applying = [...wishes.keys()];
  for (let student = applying.pop(); student !== undefined; student = applying.pop()) {
    const wishIndex = nextWish.get(student) ?? 0;
    const destination = wishes.get(student)?.[wishIndex];
    matching.set(student, null);
    if (destination === undefined) continue;
    nextWish.set(student, wishIndex + 1);

    const position = positions.get(destination)?.get(student);
    if (position === undefined) {
      applying.push(student);
      continue;
    }
    const holding = held.get(destination) ?? [];
    const better = holding.findIndex((other) => other.position > position);
    holding.splice(better === -1 ? holding.length : better, 0, { student, position });
    held.set(destination, holding);
    matching.set(student, destination);
    const rejected = holding.length > (seats.get(destination) ?? 0) ? holding.pop() : undefined;
    if (rejected) applying.push(rejected.student);
  }
  return matching;
}
