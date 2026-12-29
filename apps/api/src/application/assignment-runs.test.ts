import { type AssignmentInput, contentHash, ENGINE_VERSION } from "@pmi/domain";
import { describe, expect, it } from "vitest";
import { sampleConfiguration, sampleInput } from "../testing/assignment.ts";
import { createMemoryStores } from "../testing/stores.ts";
import { replayRun, runAssignment } from "./assignment-runs.ts";

const code = (value: string) => expect.objectContaining({ code: value });

/** Each reading of the clock is `step` milliseconds after the previous one. */
async function setUp({ step = 7.5, input = sampleInput("cohort") } = {}) {
  const stores = createMemoryStores();
  const version = await stores.configurations.create("Standard", sampleConfiguration);
  let now = 100;
  const deps = {
    ...stores,
    cohorts: {
      load: async (id: string): Promise<AssignmentInput | null> => (id === "cohort" ? input : null),
    },
    clock: {
      now() {
        now += step;
        return now;
      },
    },
  };
  const command = {
    configurationVersionId: version.id,
    cohortId: "cohort",
    algorithm: "gale-shapley",
  } as const;
  return { deps, command };
}

describe("runAssignment", () => {
  it("stores the input, both hashes, the engine version and the duration", async () => {
    const { deps, command } = await setUp();
    const run = await runAssignment(deps, command);
    expect(run).toMatchObject({
      configurationVersionId: command.configurationVersionId,
      algorithm: "gale-shapley",
      engineVersion: ENGINE_VERSION,
      input: sampleInput("cohort"),
      inputHash: contentHash(sampleInput("cohort")),
      resultHash: contentHash(run.result),
      durationMs: 7.5,
    });
    expect(run.result.assignments).toMatchObject([
      { studentId: "s1", destinationId: "x" },
      { studentId: "s2", destinationId: null },
    ]);
    expect(await deps.runs.get(run.id)).toEqual(run);
  });

  it("stores the input sorted, so its order does not change the hashes", async () => {
    const { cohort, destinations } = sampleInput("cohort");
    const students = [...cohort.students].reverse();
    const shuffled = await setUp({ input: { cohort: { ...cohort, students }, destinations } });
    const sorted = await setUp();
    const a = await runAssignment(shuffled.deps, shuffled.command);
    const b = await runAssignment(sorted.deps, sorted.command);
    expect(a.input).toEqual(b.input);
    expect([a.inputHash, a.resultHash]).toEqual([b.inputHash, b.resultHash]);
  });

  it("keeps the duration out of the result hash", async () => {
    const fast = await setUp({ step: 1 });
    const slow = await setUp({ step: 4_000 });
    const a = await runAssignment(fast.deps, fast.command);
    const b = await runAssignment(slow.deps, slow.command);
    expect(a.durationMs).not.toBe(b.durationMs);
    expect(a.resultHash).toBe(b.resultHash);
  });

  it("refuses an unknown configuration version or cohort, and stores nothing", async () => {
    const { deps, command } = await setUp();
    await expect(
      runAssignment(deps, { ...command, configurationVersionId: "unknown" }),
    ).rejects.toThrow(code("rule_configuration_version.not_found"));
    await expect(runAssignment(deps, { ...command, cohortId: "unknown" })).rejects.toThrow(
      code("cohort.not_found"),
    );
    expect(deps.storedRuns.size).toBe(0);
  });
});

describe("replayRun", () => {
  it("finds the same result", async () => {
    const { deps, command } = await setUp();
    const run = await runAssignment(deps, command);
    expect(await replayRun(deps, run.id)).toEqual({
      matches: true,
      storedHash: run.resultHash,
      replayedHash: run.resultHash,
      storedEngineVersion: ENGINE_VERSION,
      currentEngineVersion: ENGINE_VERSION,
    });
  });

  it("reports a stored result that no longer matches", async () => {
    const { deps, command } = await setUp();
    const { id: _id, createdAt: _createdAt, ...run } = await runAssignment(deps, command);
    const altered = await deps.runs.save({ ...run, resultHash: "altered", engineVersion: 0 });
    expect(await replayRun(deps, altered.id)).toEqual({
      matches: false,
      storedHash: "altered",
      replayedHash: run.resultHash,
      storedEngineVersion: 0,
      currentEngineVersion: ENGINE_VERSION,
    });
  });

  it("refuses an unknown run", async () => {
    const { deps } = await setUp();
    await expect(replayRun(deps, "unknown")).rejects.toThrow(code("assignment_run.not_found"));
  });
});
