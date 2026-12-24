/** Base class for business-rule violations raised by the domain. */
export class DomainError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
  }
}

/** One problem in a rule configuration; the path points at the field, for example `criteria.2.key`. */
export type ConfigurationIssue = { path: string; message: string };

/** Lists every problem found in a rule configuration, so a form can show them all at once. */
export class InvalidRuleConfigurationError extends DomainError {
  readonly issues: ConfigurationIssue[];

  constructor(issues: ConfigurationIssue[]) {
    const details = issues.map((issue) => `${issue.path}: ${issue.message}`).join(" ");
    super("rule_configuration.invalid", `The rule configuration is invalid. ${details}`);
    this.name = "InvalidRuleConfigurationError";
    this.issues = issues;
  }
}
