import type { AssignmentInput } from "@pmi/domain";

/** Provides a cohort with the destinations it can wish; null when the cohort does not exist. */
export type CohortSource = { load(cohortId: string): Promise<AssignmentInput | null> };
