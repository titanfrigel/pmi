import { type ConfigurationIssue, DomainError, InvalidRuleConfigurationError } from "../errors.ts";
import type { Destination } from "../input.ts";

/** `zeroAt` above `hundredAt` means lower is better. The threshold is a limit on the raw value. */
export type Criterion = {
  key: string;
  label: string;
  scale: { zeroAt: number; hundredAt: number };
  default: number;
  weight: number;
  threshold?: number;
};

export type BonusCondition =
  | { type: "student"; criterion: string; atLeast: number }
  | { type: "destination"; tag: string; includes: string };

/** Points are granted when every condition holds. */
export type Bonus = { key: string; label: string; points: number; when: BonusCondition[] };

/** Ties compare the raw values of the listed criteria, in order. */
export type RuleConfiguration = {
  formatVersion: 1;
  criteria: Criterion[];
  bonuses: Bonus[];
  tieBreaks: string[];
};

/** Checks what a schema cannot: references, uniqueness and usable scales and weights. */
export function checkRuleConfiguration(configuration: RuleConfiguration): void {
  const { criteria, bonuses, tieBreaks } = configuration;
  const criterionKeys = new Set(criteria.map((criterion) => criterion.key));
  const issues: ConfigurationIssue[] = [];

  reportRepeats(
    criteria.map((criterion) => criterion.key),
    (index) => `criteria.${index}.key`,
    issues,
  );
  criteria.forEach(({ scale }, index) => {
    if (scale.zeroAt === scale.hundredAt) {
      issues.push({
        path: `criteria.${index}.scale`,
        message: "The values worth 0 and 100 must be different.",
      });
    }
  });
  if (!criteria.some((criterion) => criterion.weight > 0)) {
    issues.push({ path: "criteria", message: "At least one criterion needs a positive weight." });
  }

  reportRepeats(
    bonuses.map((bonus) => bonus.key),
    (index) => `bonuses.${index}.key`,
    issues,
  );
  bonuses.forEach((bonus, bonusIndex) => {
    bonus.when.forEach((condition, conditionIndex) => {
      if (condition.type === "student" && !criterionKeys.has(condition.criterion)) {
        issues.push({
          path: `bonuses.${bonusIndex}.when.${conditionIndex}.criterion`,
          message: `${condition.criterion} is not a criterion.`,
        });
      }
    });
  });

  reportRepeats(tieBreaks, (index) => `tieBreaks.${index}`, issues);
  tieBreaks.forEach((key, index) => {
    if (!criterionKeys.has(key)) {
      issues.push({ path: `tieBreaks.${index}`, message: `${key} is not a criterion.` });
    }
  });

  if (issues.length > 0) throw new InvalidRuleConfigurationError(issues);
}

function reportRepeats(
  keys: string[],
  pathOf: (index: number) => string,
  issues: ConfigurationIssue[],
): void {
  const seen = new Set<string>();
  keys.forEach((key, index) => {
    if (seen.has(key)) issues.push({ path: pathOf(index), message: `${key} appears twice.` });
    seen.add(key);
  });
}

/** Refuses a requirement the configuration does not know, instead of silently ignoring it. */
export function checkRequirements(
  destination: Destination,
  configuration: RuleConfiguration,
): void {
  const criterionKeys = new Set(configuration.criteria.map((criterion) => criterion.key));
  for (const key of Object.keys(destination.requirements)) {
    if (!criterionKeys.has(key)) {
      throw new DomainError(
        "destination.undeclared_requirement",
        `Destination ${destination.id} has a requirement on ${key}, which is not a criterion.`,
      );
    }
  }
}
