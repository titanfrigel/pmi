import { type Cohort, checkInput, type Destination } from "../input.ts";
import {
  checkRequirements,
  checkRuleConfiguration,
  type RuleConfiguration,
} from "../rules/configuration.ts";
import { type Evaluation, evaluateStudent } from "../rules/evaluate.ts";
import { type Applicant, rankApplicants, toApplicant } from "../rules/rank.ts";
import { boston } from "./boston.ts";
import { galeShapley } from "./gale-shapley.ts";
import type { Algorithm, Market, Matching } from "./market.ts";
import { countMetrics, type RunMetrics } from "./metrics.ts";
import { explainMissedWish, type MissedWish, type Outcome } from "./reasons.ts";

/** Raise it whenever a code change alters a result, so that old runs can be told apart. */
export const ENGINE_VERSION = 1;

export type AssignmentInput = { cohort: Cohort; destinations: Destination[] };

export type StudentAssignment = {
  studentId: string;
  destinationId: string | null;
  /** Starts at 1; null when unassigned. */
  wishRank: number | null;
  /** Every wish ranked above the one obtained, or every wish when unassigned. */
  missedWishes: MissedWish[];
};

/** Assignments are sorted by student id. */
export type AssignmentResult = { assignments: StudentAssignment[]; metrics: RunMetrics };

type Candidacy = { evaluation: Evaluation; applicant: Applicant };
/** By destination id, then by student id. */
type Candidacies = Map<string, Map<string, Candidacy>>;

const algorithms: Record<Algorithm, (market: Market) => Matching> = {
  "gale-shapley": galeShapley,
  boston,
};

/** Checks the input, scores and ranks every wish, assigns, and explains the result. */
export function assignStudents(
  input: AssignmentInput,
  configuration: RuleConfiguration,
  algorithm: Algorithm,
): AssignmentResult {
  checkRuleConfiguration(configuration);
  checkInput(input.cohort, input.destinations);
  for (const destination of input.destinations) checkRequirements(destination, configuration);

  const normalised = normaliseInput(input);
  const { tieBreaks } = configuration;
  const candidacies = evaluateWishes(normalised, configuration);
  const market = buildMarket(normalised, candidacies, tieBreaks);
  const matching = algorithms[algorithm](market);
  const outcomes = findOutcomes(market, matching, candidacies);

  const assignments = normalised.cohort.students.map(({ id, wishes }) => {
    const destinationId = matching.get(id) ?? null;
    const wishRank = destinationId === null ? null : wishes.indexOf(destinationId) + 1;
    const missed = wishRank === null ? wishes : wishes.slice(0, wishRank - 1);
    const missedWishes = missed.map((wish, index) => {
      const { evaluation, applicant } = known(candidacies.get(wish)?.get(id));
      const reason = explainMissedWish(evaluation, applicant, known(outcomes.get(wish)), tieBreaks);
      return { destinationId: wish, wishRank: index + 1, reason };
    });
    return { studentId: id, destinationId, wishRank, missedWishes };
  });
  return { assignments, metrics: countMetrics(market, matching) };
}

/** Sorts students and destinations by id, so that equal inputs have the same hash. */
export function normaliseInput({ cohort, destinations }: AssignmentInput): AssignmentInput {
  return {
    cohort: { ...cohort, students: [...cohort.students].sort(byId) },
    destinations: [...destinations].sort(byId),
  };
}

function evaluateWishes(
  { cohort, destinations }: AssignmentInput,
  configuration: RuleConfiguration,
): Candidacies {
  const destinationsById = new Map(destinations.map((one) => [one.id, one]));
  const candidacies: Candidacies = new Map(destinations.map((one) => [one.id, new Map()]));
  for (const student of cohort.students) {
    for (const wish of student.wishes) {
      const evaluation = evaluateStudent(student, known(destinationsById.get(wish)), configuration);
      const applicant = toApplicant(evaluation, configuration, cohort.seed);
      candidacies.get(wish)?.set(student.id, { evaluation, applicant });
    }
  }
  return candidacies;
}

function buildMarket(
  { cohort, destinations }: AssignmentInput,
  candidacies: Candidacies,
  tieBreaks: string[],
): Market {
  const rankings = new Map(
    [...candidacies].map(([destinationId, byStudent]) => {
      const eligible = [...byStudent.values()].filter(({ evaluation }) => evaluation.eligible);
      const ranked = rankApplicants(
        eligible.map(({ applicant }) => applicant),
        tieBreaks,
      );
      return [destinationId, ranked.map((applicant) => applicant.studentId)];
    }),
  );
  return {
    wishes: new Map(cohort.students.map(({ id, wishes }) => [id, wishes])),
    rankings,
    seats: new Map(destinations.map(({ id, seats }) => [id, seats])),
  };
}

function findOutcomes(
  market: Market,
  matching: Matching,
  candidacies: Candidacies,
): Map<string, Outcome> {
  return new Map(
    [...market.rankings].map(([destinationId, ranking]) => {
      const admitted = ranking.filter((student) => matching.get(student) === destinationId);
      const lastAdmitted = candidacies.get(destinationId)?.get(admitted.at(-1) ?? "")?.applicant;
      const rounds = admitted.map(
        (student) => known(market.wishes.get(student)).indexOf(destinationId) + 1,
      );
      const seats = known(market.seats.get(destinationId));
      return [destinationId, { seats, lastAdmitted, lastRound: Math.max(0, ...rounds) }];
    }),
  );
}

/** For lookups that `checkInput` guarantees. */
function known<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("An id is missing from checked input.");
  return value;
}

function byId(a: { id: string }, b: { id: string }): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
