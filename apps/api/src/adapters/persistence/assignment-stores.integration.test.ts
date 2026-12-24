import {
  type AssignmentInput,
  assignStudents,
  contentHash,
  ENGINE_VERSION,
  type RuleConfiguration,
} from "@pmi/domain";
import { eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { NewAssignmentRun } from "../../application/ports/assignment-runs.ts";
import { createAssignmentRunStore } from "./assignment-run-store.ts";
import { createDatabase, type Database } from "./database.ts";
import { runMigrations } from "./migrate.ts";
import { createRuleConfigurationStore } from "./rule-configuration-store.ts";
import { assignmentInputs, assignmentRuns, ruleConfigurationVersions } from "./schema/index.ts";

const url = process.env.DATABASE_URL;
const poolOptions = { onIdleClientError: () => {} };
const unknownId = "00000000-0000-4000-8000-000000000000";

const configuration: RuleConfiguration = {
  formatVersion: 1,
  criteria: [
    {
      key: "gpa",
      label: "GPA",
      scale: { zeroAt: 0.5, hundredAt: 4 },
      default: 0,
      weight: 1,
      threshold: 2.25,
    },
  ],
  bonuses: [],
  tieBreaks: ["gpa"],
};

const input = (cohortId: string): AssignmentInput => ({
  cohort: {
    id: cohortId,
    seed: "seed",
    students: [
      { id: "s1", attributes: { gpa: 3.35 }, wishes: ["x"] },
      { id: "s2", attributes: { gpa: 3.1 }, wishes: ["x"] },
    ],
  },
  destinations: [{ id: "x", seats: 1, requirements: { gpa: 2.7 }, tags: {} }],
});

function newRun(configurationVersionId: string, runInput: AssignmentInput): NewAssignmentRun {
  const result = assignStudents(runInput, configuration, "boston");
  return {
    configurationVersionId,
    input: runInput,
    inputHash: contentHash(runInput),
    algorithm: "boston",
    engineVersion: ENGINE_VERSION,
    result,
    resultHash: contentHash(result),
    durationMs: 12.345,
  };
}

// Each test creates its own configuration and cohort, so rows left by earlier runs do not matter.
describe.skipIf(url === undefined)("assignment stores (integration)", () => {
  let database: Database;
  const configurations = () => createRuleConfigurationStore(database.db);
  const runs = () => createAssignmentRunStore(database.db);

  beforeAll(async () => {
    await runMigrations(url as string, poolOptions);
    database = createDatabase(url as string, poolOptions);
  });
  afterAll(() => database?.close());

  it("reads a configuration version back as it was saved", async () => {
    const created = await configurations().create("Standard", configuration);
    expect(created).toMatchObject({ version: 1, document: configuration });
    expect(await configurations().getVersion(created.id)).toEqual(created);
    expect(await configurations().getVersion(unknownId)).toBeNull();
  });

  it("numbers simultaneous versions without losing any", async () => {
    const { configurationId } = await configurations().create("Busy", configuration);
    const versions = await Promise.all(
      Array.from({ length: 10 }, (_, weight) =>
        configurations().addVersion(configurationId, {
          ...configuration,
          criteria: configuration.criteria.map((one) => ({ ...one, weight: weight + 1 })),
        }),
      ),
    );
    const numbers = versions.map((one) => one?.version ?? 0).sort((a, b) => a - b);
    expect(numbers).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it("adds no version to an unknown configuration", async () => {
    expect(await configurations().addVersion(unknownId, configuration)).toBeNull();
  });

  it("reads a run back as it was saved, with the same hashes", async () => {
    const version = await configurations().create("Standard", configuration);
    const saved = await runs().save(newRun(version.id, input(version.id)));
    const read = await runs().get(saved.id);
    expect(read).toEqual(saved);
    expect(contentHash(read?.input)).toBe(saved.inputHash);
    expect(contentHash(read?.result)).toBe(saved.resultHash);
    expect(await runs().get(unknownId)).toBeNull();
  });

  it("stores the input once for two runs on the same input", async () => {
    const version = await configurations().create("Standard", configuration);
    const run = newRun(version.id, input(version.id));
    const [first, second] = [await runs().save(run), await runs().save(run)];
    expect(second.id).not.toBe(first.id);
    const stored = await database.db
      .select()
      .from(assignmentInputs)
      .where(eq(assignmentInputs.hash, run.inputHash));
    expect(stored).toHaveLength(1);
  });

  it("refuses to change or delete versions, inputs and runs", async () => {
    const version = await configurations().create("Standard", configuration);
    const run = await runs().save(newRun(version.id, input(version.id)));
    const refusal = (table: string) => ({
      cause: expect.objectContaining({ message: `${table} rows are immutable` }),
    });
    const createdAt = new Date();
    const rows: [string, PgTable, ReturnType<typeof eq>][] = [
      [
        "rule_configuration_versions",
        ruleConfigurationVersions,
        eq(ruleConfigurationVersions.id, version.id),
      ],
      ["assignment_inputs", assignmentInputs, eq(assignmentInputs.hash, run.inputHash)],
      ["assignment_runs", assignmentRuns, eq(assignmentRuns.id, run.id)],
    ];
    for (const [name, table, isRow] of rows) {
      await expect(database.db.update(table).set({ createdAt }).where(isRow)).rejects.toMatchObject(
        refusal(name),
      );
      await expect(database.db.delete(table).where(isRow)).rejects.toMatchObject(refusal(name));
    }
  });
});
