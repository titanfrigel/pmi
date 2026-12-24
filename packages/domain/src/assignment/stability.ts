import type { Market, Matching } from "./market.ts";

/**
 * Finds every student who prefers a destination to what they obtained while that destination has a
 * free seat or admitted someone it ranks lower. Kept apart from the algorithms, so that a mistake
 * in one of them cannot hide itself here.
 */
export function findBlockingPairs(
  market: Market,
  matching: Matching,
): { studentId: string; destinationId: string }[] {
  const pairs: { studentId: string; destinationId: string }[] = [];
  for (const [destinationId, ranking] of market.rankings) {
    const admitted = ranking.filter((student) => matching.get(student) === destinationId);
    const hasFreeSeat = admitted.length < (market.seats.get(destinationId) ?? 0);
    const lastAdmitted = admitted.at(-1);
    for (const studentId of ranking) {
      // From the last admitted student on, nobody is ranked above someone admitted.
      if (!hasFreeSeat && (lastAdmitted === undefined || studentId === lastAdmitted)) break;
      if (prefers(market, matching, studentId, destinationId)) {
        pairs.push({ studentId, destinationId });
      }
    }
  }
  return pairs;
}

function prefers(market: Market, matching: Matching, student: string, destination: string) {
  const obtained = matching.get(student) ?? null;
  if (obtained === destination) return false;
  if (obtained === null) return true;
  const wishes = market.wishes.get(student) ?? [];
  return wishes.indexOf(destination) < wishes.indexOf(obtained);
}
