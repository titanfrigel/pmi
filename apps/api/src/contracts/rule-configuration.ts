import {
  type ConfigurationIssue,
  checkRuleConfiguration,
  InvalidRuleConfigurationError,
  type RuleConfiguration,
} from "@pmi/domain";
import { z } from "zod";

const key = z.string().regex(/^[a-z][a-z0-9.-]*$/, {
  error: "Use lowercase letters, digits, dots and hyphens, starting with a letter.",
});
const label = z.string().min(1).max(100);

const criterion = z.strictObject({
  key,
  label,
  scale: z.strictObject({ zeroAt: z.number(), hundredAt: z.number() }),
  default: z.number(),
  weight: z.int().min(0).max(100),
  threshold: z.number().exactOptional(),
});

const bonusCondition = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("student"), criterion: z.string(), atLeast: z.number() }),
  z.strictObject({
    type: z.literal("destination"),
    tag: z.string().min(1),
    includes: z.string().min(1),
  }),
]);

const bonus = z.strictObject({
  key,
  label,
  points: z.int().min(1).max(100),
  when: z.array(bonusCondition).min(1),
});

const ruleConfigurationSchema: z.ZodType<RuleConfiguration> = z.strictObject({
  formatVersion: z.literal(1),
  criteria: z.array(criterion).min(1),
  bonuses: z.array(bonus),
  tieBreaks: z.array(z.string()),
});

/**
 * Turns untrusted JSON into a rule configuration. Wrong shapes and broken rules raise the same
 * `InvalidRuleConfigurationError`, so callers handle one error.
 */
export function parseRuleConfiguration(document: unknown): RuleConfiguration {
  const parsed = ruleConfigurationSchema.safeParse(document);
  if (!parsed.success)
    throw new InvalidRuleConfigurationError(parsed.error.issues.flatMap(toIssues));
  checkRuleConfiguration(parsed.data);
  return parsed.data;
}

function toIssues(issue: z.core.$ZodIssue): ConfigurationIssue[] {
  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((name) => ({
      path: [...issue.path, name].join("."),
      message: "Unknown field.",
    }));
  }
  return [{ path: issue.path.join("."), message: issue.message }];
}
