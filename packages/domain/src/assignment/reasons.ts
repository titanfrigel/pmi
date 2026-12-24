import type { Evaluation, FailedThreshold } from "../rules/evaluate.ts";
import { type Applicant, compareApplicants, type DecidedBy } from "../rules/rank.ts";

/**
 * `score`: everyone admitted ranks above the student. The other two exist with Boston only, where
 * someone ranked below the student was admitted first: the last seat went before the student applied
 * (`earlier_round`), or in the same round, to someone ranked above them (`same_round`).
 */
export type MissedWishReason =
  | { type: "threshold"; failed: FailedThreshold[] }
  | { type: "no_seats" }
  | { type: "score"; score: number; lastAdmittedScore: number; decidedBy: DecidedBy }
  | { type: "earlier_round"; score: number; lastAdmittedScore: number; round: number }
  | {
      type: "same_round";
      score: number;
      /** Of the last student admitted in that round. */
      lastAdmittedScore: number;
      round: number;
      decidedBy: DecidedBy;
    };

/** `wishRank` starts at 1. */
export type MissedWish = { destinationId: string; wishRank: number; reason: MissedWishReason };

/** Someone admitted, with the position of the destination among their wishes, from 1. */
export type Admitted = { applicant: Applicant; round: number };

/** Says why an evaluated student did not obtain a wish, without naming anyone else. */
export function explainMissedWish(
  { evaluation, applicant }: { evaluation: Evaluation; applicant: Applicant },
  wishRank: number,
  /** `admitted` is in the destination's order, best first. */
  destination: { seats: number; admitted: Admitted[] },
  tieBreaks: string[],
): MissedWishReason {
  if (!evaluation.eligible) return { type: "threshold", failed: evaluation.failedThresholds };
  if (destination.seats === 0) return { type: "no_seats" };

  const { score } = applicant;
  const last = lastOf(destination.admitted, evaluation);
  const overall = compareApplicants(applicant, last.applicant, tieBreaks);
  if (overall.order > 0) {
    const { decidedBy } = overall;
    return { type: "score", score, lastAdmittedScore: last.applicant.score, decidedBy };
  }

  const round = Math.max(...destination.admitted.map((one) => one.round));
  if (round < wishRank) {
    return { type: "earlier_round", score, lastAdmittedScore: last.applicant.score, round };
  }
  const lastInRound = lastOf(
    destination.admitted.filter((one) => one.round === round),
    evaluation,
  );
  const { decidedBy } = compareApplicants(applicant, lastInRound.applicant, tieBreaks);
  const lastAdmittedScore = lastInRound.applicant.score;
  return { type: "same_round", score, lastAdmittedScore, round, decidedBy };
}

function lastOf(admitted: Admitted[], { destinationId }: Evaluation): Admitted {
  const last = admitted.at(-1);
  if (!last) throw new Error(`Destination ${destinationId} refused students with seats left.`);
  return last;
}
