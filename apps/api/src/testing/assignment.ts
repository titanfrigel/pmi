import type { AssignmentInput, RuleConfiguration } from "@pmi/domain";

/** Two students compete for one seat; decimals check that storage keeps them. */
export const sampleConfiguration: RuleConfiguration = {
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

export const sampleInput = (cohortId: string): AssignmentInput => ({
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
