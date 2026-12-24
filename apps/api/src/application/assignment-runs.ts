import {
  type Algorithm,
  assignStudents,
  contentHash,
  DomainError,
  ENGINE_VERSION,
  normaliseInput,
} from "@pmi/domain";
import type { AssignmentRun, AssignmentRunStore } from "./ports/assignment-runs.ts";
import type { Clock } from "./ports/clock.ts";
import type { CohortSource } from "./ports/cohort-source.ts";
import type {
  RuleConfigurationStore,
  RuleConfigurationVersion,
} from "./ports/rule-configurations.ts";

type ReplayDependencies = { configurations: RuleConfigurationStore; runs: AssignmentRunStore };
type RunDependencies = ReplayDependencies & { cohorts: CohortSource; clock: Clock };

/** Assigns a cohort and stores the run with everything needed to compute it again. */
export async function runAssignment(
  { configurations, runs, cohorts, clock }: RunDependencies,
  command: { configurationVersionId: string; cohortId: string; algorithm: Algorithm },
): Promise<AssignmentRun> {
  const { configurationVersionId, cohortId, algorithm } = command;
  const { document } = await getVersion(configurations, configurationVersionId);
  const loaded = await cohorts.load(cohortId);
  if (!loaded) throw new DomainError("cohort.not_found", `There is no cohort ${cohortId}.`);
  const input = normaliseInput(loaded);

  const start = clock.now();
  const result = assignStudents(input, document, algorithm);
  const durationMs = clock.now() - start;

  return runs.save({
    configurationVersionId,
    input,
    inputHash: contentHash(input),
    algorithm,
    engineVersion: ENGINE_VERSION,
    result,
    resultHash: contentHash(result),
    durationMs,
  });
}

/** Computes a stored run again from its own records. A newer engine may give another result. */
export async function replayRun(
  { configurations, runs }: ReplayDependencies,
  runId: string,
): Promise<{
  matches: boolean;
  storedHash: string;
  replayedHash: string;
  storedEngineVersion: number;
  currentEngineVersion: number;
}> {
  const run = await runs.get(runId);
  if (!run) throw new DomainError("assignment_run.not_found", `There is no run ${runId}.`);
  const { document } = await getVersion(configurations, run.configurationVersionId);
  const replayedHash = contentHash(assignStudents(run.input, document, run.algorithm));
  return {
    matches: replayedHash === run.resultHash,
    storedHash: run.resultHash,
    replayedHash,
    storedEngineVersion: run.engineVersion,
    currentEngineVersion: ENGINE_VERSION,
  };
}

async function getVersion(
  configurations: RuleConfigurationStore,
  id: string,
): Promise<RuleConfigurationVersion> {
  const version = await configurations.getVersion(id);
  if (!version) {
    throw new DomainError(
      "rule_configuration_version.not_found",
      `There is no rule configuration version ${id}.`,
    );
  }
  return version;
}
