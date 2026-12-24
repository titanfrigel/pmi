import type { Evaluation, FailedThreshold } from "../rules/evaluate.ts";
import { type Applicant, compareApplicants, type DecidedBy } from "../rules/rank.ts";

export type MissedWishReason =
  | { type: "threshold"; failed: FailedThreshold[] }
  | { type: "no_seats" }
  | { type: "score"; score: number; lastAdmittedScore: number; decidedBy: DecidedBy }
  | { type: "earlier_round"; score: number; lastAdmittedScore: number; round: number };

/** `wishRank` starts at 1. */
export type MissedWish = { destinationId: string; wishRank: number; reason: MissedWishReason };

/** What the reasons need to know about a destination once everyone is assigned. */
export type Outcome = {
  seats: number;
  /** The lowest-ranked student admitted. */
  lastAdmitted: Applicant | undefined;
  /** The highest position of the destination among the admitted students' wishes, from 1. */
  lastRound: number;
};

/** Says why an evaluated student did not obtain a destination, without naming anyone else. */
export function explainMissedWish(
  evaluation: Evaluation,
  applicant: Applicant,
  { seats, lastAdmitted, lastRound }: Outcome,
  tieBreaks: string[],
): MissedWishReason {
  if (!evaluation.eligible) return { type: "threshold", failed: evaluation.failedThresholds };
  if (seats === 0) return { type: "no_seats" };
  if (lastAdmitted === undefined) {
    throw new Error(`Destination ${evaluation.destinationId} refused students with seats left.`);
  }
  const scores = { score: applicant.score, lastAdmittedScore: lastAdmitted.score };
  const { order, decidedBy } = compareApplicants(applicant, lastAdmitted, tieBreaks);
  return order < 0
    ? { type: "earlier_round", ...scores, round: lastRound }
    : { type: "score", ...scores, decidedBy };
}
