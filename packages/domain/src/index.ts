export {
  type AssignmentInput,
  type AssignmentResult,
  assignStudents,
  ENGINE_VERSION,
  normaliseInput,
  type StudentAssignment,
} from "./assignment/assign.ts";
export type { Algorithm } from "./assignment/market.ts";
export { deriveRates, type RunMetrics } from "./assignment/metrics.ts";
export type { MissedWish, MissedWishReason } from "./assignment/reasons.ts";
export { canonicalJson, contentHash } from "./canonical.ts";
export { type ConfigurationIssue, DomainError, InvalidRuleConfigurationError } from "./errors.ts";
export { type Cohort, checkInput, type Destination, type Student } from "./input.ts";
export {
  type Bonus,
  type BonusCondition,
  type Criterion,
  checkRequirements,
  checkRuleConfiguration,
  type RuleConfiguration,
} from "./rules/configuration.ts";
export { type Evaluation, evaluateStudent, type FailedThreshold } from "./rules/evaluate.ts";
export {
  type Applicant,
  compareApplicants,
  type DecidedBy,
  rankApplicants,
  toApplicant,
} from "./rules/rank.ts";
