import { createHash } from "node:crypto";
import type { RuleConfiguration } from "./configuration.ts";
import { type Evaluation, lowerIsBetter } from "./evaluate.ts";

/** What a destination needs to order a student. In `tieValues`, higher always wins. */
export type Applicant = { studentId: string; score: number; tieValues: number[]; draw: string };

/** What separated two applicants. */
export type DecidedBy = { type: "score" } | { type: "criterion"; key: string } | { type: "draw" };

export function toApplicant(
  evaluation: Evaluation,
  configuration: RuleConfiguration,
  seed: string,
): Applicant {
  const { studentId, score } = evaluation;
  const values = new Map(evaluation.criteria.map(({ key, value }) => [key, value]));
  const lowerWins = new Set(
    configuration.criteria.filter(lowerIsBetter).map((criterion) => criterion.key),
  );
  const tieValues = configuration.tieBreaks.map((key) => {
    const value = values.get(key) ?? 0;
    return lowerWins.has(key) ? -value : value;
  });
  // Depends on the seed and this student only, so adding students never reorders the others.
  const draw = createHash("sha256")
    .update(JSON.stringify([seed, studentId]))
    .digest("hex");
  return { studentId, score, tieValues, draw };
}

/** A negative `order` puts `a` first. */
export function compareApplicants(
  a: Applicant,
  b: Applicant,
  tieBreaks: string[],
): { order: number; decidedBy: DecidedBy } {
  if (a.score !== b.score) return { order: b.score - a.score, decidedBy: { type: "score" } };
  for (const [index, key] of tieBreaks.entries()) {
    const difference = (b.tieValues[index] ?? 0) - (a.tieValues[index] ?? 0);
    if (difference !== 0) return { order: difference, decidedBy: { type: "criterion", key } };
  }
  const order = a.draw < b.draw ? -1 : a.draw > b.draw ? 1 : 0;
  return { order, decidedBy: { type: "draw" } };
}

/** Best first, in a new array. */
export function rankApplicants(applicants: Applicant[], tieBreaks: string[]): Applicant[] {
  return [...applicants].sort((a, b) => compareApplicants(a, b, tieBreaks).order);
}
