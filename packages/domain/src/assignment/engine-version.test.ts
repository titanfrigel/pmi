import { expect, it } from "vitest";
import { contentHash } from "../canonical.ts";
import { buildInput } from "../testing/cohorts.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import { assignStudents, ENGINE_VERSION } from "./assign.ts";

/** One hash per engine version. Entries are never edited: stored runs refer to them. */
const pinned: Record<number, string> = {
  1: "63e426323530ea253804443e8f7dd57040ee2c3a18554d8ac5d1a6cf1c249122",
};

it("gives the result pinned for the current engine version", () => {
  const input = buildInput({ seed: 1, students: 50, destinations: 10, scenario: "balanced" });
  const results = (["gale-shapley", "boston"] as const).map((algorithm) =>
    assignStudents(input, exampleConfiguration, algorithm),
  );
  expect(
    contentHash(results),
    "Results changed: raise ENGINE_VERSION and add an entry here. Never edit an existing one.",
  ).toBe(pinned[ENGINE_VERSION]);
});
