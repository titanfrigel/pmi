import type { Algorithm, AssignmentInput, AssignmentResult } from "@pmi/domain";

export type NewAssignmentRun = {
  configurationVersionId: string;
  /** The students and destinations as they were for this run. */
  input: AssignmentInput;
  inputHash: string;
  algorithm: Algorithm;
  engineVersion: number;
  result: AssignmentResult;
  resultHash: string;
  /** Scoring to metrics, without database access. */
  durationMs: number;
};

export type AssignmentRun = NewAssignmentRun & { id: string; createdAt: Date };

/** Stored runs never change. */
export type AssignmentRunStore = {
  save(run: NewAssignmentRun): Promise<AssignmentRun>;
  get(runId: string): Promise<AssignmentRun | null>;
};
