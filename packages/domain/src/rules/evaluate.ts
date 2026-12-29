import type { Destination, Student } from "../input.ts";
import {
  type BonusCondition,
  type Criterion,
  checkRequirements,
  type RuleConfiguration,
} from "./configuration.ts";

export type FailedThreshold = {
  key: string;
  value: number;
  limit: number;
  source: "configuration" | "destination";
};

/** Scores and normalised values are integer thousandths of a point: 73125 means 73.125. */
export type Evaluation = {
  studentId: string;
  destinationId: string;
  eligible: boolean;
  score: number;
  criteria: {
    key: string;
    value: number;
    defaulted: boolean;
    normalised: number;
    weight: number;
  }[];
  bonuses: { key: string; points: number }[];
  failedThresholds: FailedThreshold[];
};

/** Scores one student for one destination. Ineligible students keep their full breakdown. */
export function evaluateStudent(
  student: Student,
  destination: Destination,
  configuration: RuleConfiguration,
): Evaluation {
  checkRequirements(destination, configuration);

  const values = new Map<string, number>();
  const criteria: Evaluation["criteria"] = [];
  const failedThresholds: FailedThreshold[] = [];
  let weightedSum = 0;
  let totalWeight = 0;
  for (const criterion of configuration.criteria) {
    const given = ownValue(student.attributes, criterion.key);
    const value = given ?? criterion.default;
    const normalised = normalise(value, criterion);
    values.set(criterion.key, value);
    criteria.push({
      key: criterion.key,
      value,
      defaulted: given === undefined,
      normalised,
      weight: criterion.weight,
    });
    weightedSum += criterion.weight * normalised;
    totalWeight += criterion.weight;
    const failed = failedThreshold(value, criterion, destination);
    if (failed) failedThresholds.push(failed);
  }

  const bonuses = configuration.bonuses
    .filter((bonus) => bonus.when.every((condition) => holds(condition, values, destination)))
    .map(({ key, points }) => ({ key, points }));
  const bonusPoints = bonuses.reduce((sum, bonus) => sum + bonus.points, 0);

  return {
    studentId: student.id,
    destinationId: destination.id,
    eligible: failedThresholds.length === 0,
    score: Math.round(weightedSum / totalWeight) + 1000 * bonusPoints,
    criteria,
    bonuses,
    failedThresholds,
  };
}

/** Lower is better when the value worth 0 is above the value worth 100. */
export function lowerIsBetter({ scale }: Criterion): boolean {
  return scale.zeroAt > scale.hundredAt;
}

function normalise(value: number, { scale }: Criterion): number {
  const position = (value - scale.zeroAt) / (scale.hundredAt - scale.zeroAt);
  return Math.round(Math.min(Math.max(position, 0), 1) * 100_000);
}

function failedThreshold(
  value: number,
  criterion: Criterion,
  destination: Destination,
): FailedThreshold | undefined {
  const { key, threshold: configured } = criterion;
  const required = ownValue(destination.requirements, key);
  const lower = lowerIsBetter(criterion);
  const isStricter = (limit: number, other: number) => (lower ? limit < other : limit > other);

  const destinationDecides =
    required !== undefined && (configured === undefined || isStricter(required, configured));
  const limit = destinationDecides ? required : configured;
  if (limit === undefined || !isStricter(limit, value)) return undefined;
  return { key, value, limit, source: destinationDecides ? "destination" : "configuration" };
}

function holds(
  condition: BonusCondition,
  values: ReadonlyMap<string, number>,
  destination: Destination,
): boolean {
  if (condition.type === "destination") {
    return ownValue(destination.tags, condition.tag)?.includes(condition.includes) ?? false;
  }
  const value = values.get(condition.criterion);
  return value !== undefined && value >= condition.atLeast;
}

/** Reads data only, so a key such as `constructor` never finds a built-in property. */
function ownValue<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}
