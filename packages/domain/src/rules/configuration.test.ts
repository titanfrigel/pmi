import { describe, expect, it } from "vitest";
import { InvalidRuleConfigurationError } from "../errors.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import {
  type Criterion,
  checkRequirements,
  checkRuleConfiguration,
  type RuleConfiguration,
} from "./configuration.ts";

function issuePaths(configuration: RuleConfiguration): string[] {
  try {
    checkRuleConfiguration(configuration);
  } catch (error) {
    if (error instanceof InvalidRuleConfigurationError) {
      expect(error.code).toBe("rule_configuration.invalid");
      return error.issues.map((issue) => issue.path);
    }
    throw error;
  }
  return [];
}

const { criteria, bonuses } = exampleConfiguration;
const changeCriterion = (index: number, change: Partial<Criterion>) =>
  criteria.map((criterion, i) => (i === index ? { ...criterion, ...change } : criterion));

describe("checkRuleConfiguration", () => {
  it("accepts the example configuration", () => {
    expect(issuePaths(exampleConfiguration)).toEqual([]);
  });

  it.each<[string, Partial<RuleConfiguration>, string]>([
    [
      "a duplicate criterion key",
      { criteria: changeCriterion(1, { key: "gpa" }), tieBreaks: ["gpa"] },
      "criteria.1.key",
    ],
    ["a duplicate bonus key", { bonuses: [...bonuses, ...bonuses] }, "bonuses.1.key"],
    [
      "a scale without a range",
      { criteria: changeCriterion(0, { scale: { zeroAt: 4, hundredAt: 4 } }) },
      "criteria.0.scale",
    ],
    [
      "no positive weight",
      { criteria: criteria.map((criterion) => ({ ...criterion, weight: 0 })) },
      "criteria",
    ],
    [
      "a bonus on an unknown criterion",
      {
        bonuses: [
          {
            key: "bonus",
            label: "Bonus",
            points: 1,
            when: [{ type: "student", criterion: "unknown", atLeast: 1 }],
          },
        ],
      },
      "bonuses.0.when.0.criterion",
    ],
    ["a tie on an unknown criterion", { tieBreaks: ["unknown"] }, "tieBreaks.0"],
    ["a repeated tie", { tieBreaks: ["gpa", "gpa"] }, "tieBreaks.1"],
  ])("rejects %s", (_name, change, path) => {
    expect(issuePaths({ ...exampleConfiguration, ...change })).toEqual([path]);
  });

  it("reports every problem at once", () => {
    const paths = issuePaths({
      ...exampleConfiguration,
      criteria: changeCriterion(0, { scale: { zeroAt: 1, hundredAt: 1 } }),
      tieBreaks: ["unknown"],
    });
    expect(paths).toEqual(["criteria.0.scale", "tieBreaks.0"]);
  });
});

describe("checkRequirements", () => {
  const destination = { id: "x", seats: 1, tags: {} };

  it("accepts requirements on declared criteria", () => {
    expect(() =>
      checkRequirements({ ...destination, requirements: { gpa: 3 } }, exampleConfiguration),
    ).not.toThrow();
  });

  it("rejects a requirement the configuration does not declare", () => {
    const check = () =>
      checkRequirements(
        { ...destination, requirements: { "language.german": 4 } },
        exampleConfiguration,
      );
    expect(check).toThrow(expect.objectContaining({ code: "destination.undeclared_requirement" }));
    expect(check).toThrow(/x.*language\.german/);
  });
});
