import { randomUUID } from "node:crypto";
import type { AssignmentRun, AssignmentRunStore } from "../application/ports/assignment-runs.ts";
import type {
  RuleConfigurationStore,
  RuleConfigurationVersion,
} from "../application/ports/rule-configurations.ts";

/** In-memory stores. They copy what they receive, so later changes to it do not reach them. */
export function createMemoryStores() {
  const versions = new Map<string, RuleConfigurationVersion>();
  const runs = new Map<string, AssignmentRun>();

  function addVersion(configurationId: string, document: RuleConfigurationVersion["document"]) {
    const version =
      [...versions.values()].filter((one) => one.configurationId === configurationId).length + 1;
    const added = { id: randomUUID(), configurationId, version, document, createdAt: new Date() };
    versions.set(added.id, structuredClone(added));
    return added;
  }

  const configurations: RuleConfigurationStore = {
    create: async (_name, document) => addVersion(randomUUID(), document),
    addVersion: async (configurationId, document) =>
      [...versions.values()].some((one) => one.configurationId === configurationId)
        ? addVersion(configurationId, document)
        : null,
    getVersion: async (id) => versions.get(id) ?? null,
  };
  const runStore: AssignmentRunStore = {
    async save(run) {
      const saved = { ...structuredClone(run), id: randomUUID(), createdAt: new Date() };
      runs.set(saved.id, saved);
      return saved;
    },
    get: async (id) => runs.get(id) ?? null,
  };
  return { configurations, runs: runStore, storedVersions: versions, storedRuns: runs };
}
