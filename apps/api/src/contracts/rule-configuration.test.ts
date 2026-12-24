import { readFileSync } from "node:fs";
import { InvalidRuleConfigurationError, type RuleConfiguration } from "@pmi/domain";
import { describe, expect, it } from "vitest";
import { parseRuleConfiguration } from "./rule-configuration.ts";

const standardUrl = new URL("../../../../data/rule-configurations/standard.json", import.meta.url);
const standard = (): RuleConfiguration => JSON.parse(readFileSync(standardUrl, "utf8"));

/** Writes `value` at a dotted path; undefined removes the field. */
function changed(path: string, value: unknown): unknown {
  const document = standard();
  const keys = path.split(".");
  const last = keys.pop() as string;
  let target = document as unknown as Record<string, unknown>;
  for (const key of keys) target = target[key] as Record<string, unknown>;
  if (value === undefined) delete target[last];
  else target[last] = value;
  return document;
}

function issuePaths(document: unknown): string[] {
  try {
    parseRuleConfiguration(document);
  } catch (error) {
    if (error instanceof InvalidRuleConfigurationError) {
      return error.issues.map((issue) => issue.path);
    }
    throw error;
  }
  return [];
}

describe("parseRuleConfiguration", () => {
  it("returns the standard configuration unchanged", () => {
    expect(parseRuleConfiguration(standard())).toEqual(standard());
  });

  it.each<[string, string, unknown]>([
    ["an unknown field", "criteria.0.colour", "blue"],
    ["an unknown format version", "formatVersion", 2],
    ["a weight above 100", "criteria.0.weight", 101],
    ["a fractional weight", "criteria.0.weight", 1.5],
    ["a negative weight", "criteria.0.weight", -1],
    ["a bonus without points", "bonuses.0.points", 0],
    ["an uppercase key", "criteria.3.key", "Absences"],
    ["an empty label", "criteria.0.label", ""],
    ["a missing default", "criteria.0.default", undefined],
    ["a null threshold", "criteria.0.threshold", null],
    ["a value given as text", "criteria.0.scale.hundredAt", "4"],
    ["a bonus granted to everyone", "bonuses.0.when", []],
    ["an unknown kind of condition", "bonuses.0.when.0.type", "campus"],
  ])("rejects %s and names the field", (_name, path, value) => {
    expect(issuePaths(changed(path, value))).toEqual([path]);
  });

  it("reports an undefined threshold like any other wrong value", () => {
    const document = standard();
    Object.assign(document.criteria[0] as object, { threshold: undefined });
    expect(issuePaths(document)).toEqual(["criteria.0.threshold"]);
  });

  it("reports broken references and duplicates with the same error", () => {
    expect(issuePaths(changed("criteria.4.key", "absences"))).toContain("criteria.4.key");
  });

  it("rejects a document that is not an object", () => {
    expect(issuePaths("gpa")).toEqual([""]);
  });
});
