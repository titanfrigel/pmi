import { expect, it } from "vitest";
import { contentHash } from "../canonical.ts";
import { buildInput } from "../testing/cohorts.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import { assignStudents, ENGINE_VERSION } from "./assign.ts";

/** One hash per engine version. Entries are never edited: stored runs refer to them. */
const pinned: Record<number, string> = {
  1: "91c07e5679695349519a0579a94ed8849b0f4c3baa3c10f2dcd77187f7a322a3",
};

it("gives the result pinned for the current engine version", () => {
  const input = buildInput({ seed: 1, students: 50, destinations: 10, scenario: "balanced" });
  // Twins are equal on everything, so the pinned result also covers the draw.
  const twins = input.cohort.students.map((one) => ({ ...one, id: `twin-${one.id}` }));
  input.cohort.students.push(...twins);
  const results = (["gale-shapley", "boston"] as const).map((algorithm) =>
    assignStudents(input, exampleConfiguration, algorithm),
  );
  expect(JSON.stringify(results)).toContain('"decidedBy":{"type":"draw"}');
  expect(
    contentHash(results),
    "Results changed: raise ENGINE_VERSION and add an entry here. Never edit an existing one.",
  ).toBe(pinned[ENGINE_VERSION]);
});
