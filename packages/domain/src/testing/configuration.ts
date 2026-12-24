import type { RuleConfiguration } from "../rules/configuration.ts";

/** The design's example configuration, reduced to one local language. */
export const exampleConfiguration: RuleConfiguration = {
  formatVersion: 1,
  criteria: [
    {
      key: "gpa",
      label: "GPA",
      scale: { zeroAt: 0, hundredAt: 4 },
      default: 0,
      weight: 50,
      threshold: 2,
    },
    {
      key: "english",
      label: "English (IELTS)",
      scale: { zeroAt: 4, hundredAt: 9 },
      default: 0,
      weight: 30,
    },
    {
      key: "extracurricular",
      label: "Extracurricular",
      scale: { zeroAt: 0, hundredAt: 100 },
      default: 0,
      weight: 20,
    },
    {
      key: "absences",
      label: "Absences",
      scale: { zeroAt: 20, hundredAt: 0 },
      default: 0,
      weight: 0,
      threshold: 30,
    },
    {
      key: "language.spanish",
      label: "Spanish level",
      scale: { zeroAt: 0, hundredAt: 6 },
      default: 0,
      weight: 0,
    },
  ],
  bonuses: [
    {
      key: "speaks-spanish",
      label: "Speaks Spanish where courses are taught in Spanish",
      points: 5,
      when: [
        { type: "student", criterion: "language.spanish", atLeast: 3 },
        { type: "destination", tag: "teachingLanguage", includes: "Spanish" },
      ],
    },
  ],
  tieBreaks: ["gpa", "english"],
};
