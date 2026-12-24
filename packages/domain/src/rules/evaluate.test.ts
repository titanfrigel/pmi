import { describe, expect, it } from "vitest";
import type { Destination, Student } from "../input.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import type { RuleConfiguration } from "./configuration.ts";
import { evaluateStudent } from "./evaluate.ts";

const student = (attributes: Record<string, number>): Student => ({
  id: "s1",
  attributes,
  wishes: ["x"],
});
const destination = (change: Partial<Destination> = {}): Destination => ({
  id: "x",
  seats: 1,
  requirements: {},
  tags: {},
  ...change,
});
const good = { gpa: 3, english: 6.5, extracurricular: 60 };

function evaluate(
  attributes: Record<string, number>,
  change: Partial<Destination> = {},
  configuration = exampleConfiguration,
) {
  return evaluateStudent(student(attributes), destination(change), configuration);
}

function criterionOf(evaluation: ReturnType<typeof evaluate>, key: string) {
  return evaluation.criteria.find((criterion) => criterion.key === key);
}

describe("evaluateStudent", () => {
  it("averages the normalised values by weight, in thousandths of a point", () => {
    const evaluation = evaluate(good);
    expect(evaluation).toMatchObject({
      studentId: "s1",
      destinationId: "x",
      eligible: true,
      score: 64_500,
      bonuses: [],
      failedThresholds: [],
    });
    expect(evaluation.criteria.slice(0, 3)).toEqual([
      { key: "gpa", value: 3, defaulted: false, normalised: 75_000, weight: 50 },
      { key: "english", value: 6.5, defaulted: false, normalised: 50_000, weight: 30 },
      { key: "extracurricular", value: 60, defaulted: false, normalised: 60_000, weight: 20 },
    ]);
  });

  it("grants the Spanish bonus only where courses are taught in Spanish", () => {
    const attributes = { ...good, "language.spanish": 3 };
    const spanish = evaluate(attributes, { tags: { teachingLanguage: ["Spanish"] } });
    const english = evaluate(attributes, { tags: { teachingLanguage: ["English"] } });
    expect(spanish.score).toBe(69_500);
    expect(spanish.bonuses).toEqual([{ key: "speaks-spanish", points: 5 }]);
    expect(english.score).toBe(64_500);
    expect(english.bonuses).toEqual([]);
  });

  it("withholds the bonus from a student below the required level", () => {
    const attributes = { ...good, "language.spanish": 2 };
    expect(evaluate(attributes, { tags: { teachingLanguage: ["Spanish"] } }).score).toBe(64_500);
  });

  it("cuts values beyond the scale", () => {
    const evaluation = evaluate({ gpa: 5, english: 3 });
    expect(criterionOf(evaluation, "gpa")?.normalised).toBe(100_000);
    expect(criterionOf(evaluation, "english")?.normalised).toBe(0);
  });

  it.each([
    [0, 100_000],
    [10, 50_000],
    [20, 0],
  ])("normalises %i absences to %i, lower being better", (absences, normalised) => {
    expect(criterionOf(evaluate({ ...good, absences }), "absences")?.normalised).toBe(normalised);
  });

  it("uses the default for a missing attribute and says so", () => {
    expect(criterionOf(evaluate({ gpa: 3 }), "english")).toMatchObject({
      value: 0,
      defaulted: true,
    });
  });

  it("treats a criterion named like a built-in property as missing data", () => {
    const configuration: RuleConfiguration = {
      formatVersion: 1,
      criteria: [
        {
          key: "constructor",
          label: "Constructor",
          scale: { zeroAt: 0, hundredAt: 10 },
          default: 5,
          weight: 1,
        },
      ],
      bonuses: [
        {
          key: "tagged",
          label: "Tagged",
          points: 1,
          when: [{ type: "destination", tag: "toString", includes: "yes" }],
        },
      ],
      tieBreaks: [],
    };
    const evaluation = evaluate({}, {}, configuration);
    expect(evaluation).toMatchObject({ score: 50_000, eligible: true, bonuses: [] });
    expect(evaluation.criteria[0]).toMatchObject({ value: 5, defaulted: true });
  });

  it.each([
    ["the destination asks for more", { gpa: 2.9 }, { gpa: 3 }, 3, "destination"],
    ["the destination asks for less", { gpa: 1.9 }, { gpa: 1.5 }, 2, "configuration"],
    ["both limits are equal", { gpa: 1.9 }, { gpa: 2 }, 2, "configuration"],
    ["fewer is better", { gpa: 3, absences: 11 }, { absences: 10 }, 10, "destination"],
    [
      "only the destination has a limit",
      { gpa: 3, english: 6 },
      { english: 6.5 },
      6.5,
      "destination",
    ],
  ])("applies the stricter threshold when %s", (_name, attributes, requirements, limit, source) => {
    const evaluation = evaluate(attributes as Record<string, number>, {
      requirements: requirements as Record<string, number>,
    });
    expect(evaluation.eligible).toBe(false);
    expect(evaluation.failedThresholds).toEqual([expect.objectContaining({ limit, source })]);
  });

  it("accepts a value equal to the limit, in both directions", () => {
    const requirements = { gpa: 3, absences: 10 };
    expect(evaluate({ gpa: 3, absences: 10 }, { requirements }).eligible).toBe(true);
  });

  it("scores an ineligible student in full", () => {
    const evaluation = evaluate(good, { requirements: { gpa: 3.5 } });
    expect(evaluation).toMatchObject({
      eligible: false,
      score: 64_500,
      failedThresholds: [{ key: "gpa", value: 3, limit: 3.5, source: "destination" }],
    });
    expect(evaluation.criteria).toHaveLength(exampleConfiguration.criteria.length);
  });

  it("refuses a requirement the configuration does not declare", () => {
    expect(() => evaluate(good, { requirements: { "language.german": 3 } })).toThrow(
      expect.objectContaining({ code: "destination.undeclared_requirement" }),
    );
  });

  it("takes a new criterion from data alone", () => {
    const configuration: RuleConfiguration = {
      ...exampleConfiguration,
      criteria: [
        ...exampleConfiguration.criteria,
        {
          key: "personal-project",
          label: "Personal project",
          scale: { zeroAt: 0, hundredAt: 20 },
          default: 0,
          weight: 10,
        },
      ],
    };
    // (6 450 000 + 10 × 100 000) / 110 = 67 727.27, and 6 450 000 / 110 = 58 636.36
    expect(evaluate({ ...good, "personal-project": 20 }, {}, configuration).score).toBe(67_727);
    expect(evaluate(good, {}, configuration).score).toBe(58_636);
  });
});
