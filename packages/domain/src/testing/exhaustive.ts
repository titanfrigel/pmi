import type { Market, Matching } from "../assignment/market.ts";

/** Every matching that respects seats, wishes and eligibility. Only for very small markets. */
export function allMatchings(market: Market): Matching[] {
  let partial: Map<string, string | null>[] = [new Map()];
  for (const [student, wishes] of market.wishes) {
    const choices = wishes.filter((wish) => market.rankings.get(wish)?.includes(student));
    partial = partial.flatMap((matching) =>
      [null, ...choices]
        .filter((choice) => choice === null || taken(matching, choice) < seatsOf(market, choice))
        .map((choice) => new Map(matching).set(student, choice)),
    );
  }
  return partial;
}

/** The stable matchings, by a definition written apart from the checker it verifies. */
export function stableMatchings(market: Market): Matching[] {
  return allMatchings(market).filter((matching) =>
    [...market.wishes].every(([student, wishes]) => {
      const obtained = matching.get(student) ?? null;
      const preferred = obtained === null ? wishes : wishes.slice(0, wishes.indexOf(obtained));
      return preferred.every((wish) => {
        const ranking = market.rankings.get(wish) ?? [];
        const isEligible = ranking.includes(student);
        const betterAdmitted = ranking
          .slice(0, Math.max(ranking.indexOf(student), 0))
          .filter((other) => matching.get(other) === wish).length;
        // Nothing to claim when every seat is held by someone ranked higher.
        return !isEligible || betterAdmitted === seatsOf(market, wish);
      });
    }),
  );
}

function taken(matching: Matching, destination: string): number {
  return [...matching.values()].filter((obtained) => obtained === destination).length;
}

function seatsOf(market: Market, destination: string): number {
  return market.seats.get(destination) ?? 0;
}
