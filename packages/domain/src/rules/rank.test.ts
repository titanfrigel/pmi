import { describe, expect, it } from "vitest";
import type { Destination } from "../input.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import { evaluateStudent } from "./evaluate.ts";
import { type Applicant, compareApplicants, rankApplicants, toApplicant } from "./rank.ts";

const plain: Destination = { id: "x", seats: 1, requirements: {}, tags: {} };

function applicant(
  id: string,
  attributes: Record<string, number>,
  { seed = "seed", destination = plain, configuration = exampleConfiguration } = {},
): Applicant {
  const student = { id, attributes, wishes: [destination.id] };
  return toApplicant(evaluateStudent(student, destination, configuration), configuration, seed);
}
const ids = (applicants: Applicant[]) => applicants.map((one) => one.studentId);
const twenty = Array.from({ length: 20 }, (_, index) => `s${index}`);

describe("compareApplicants", () => {
  const { tieBreaks } = exampleConfiguration;

  it("puts the higher score first", () => {
    const best = applicant("s1", { gpa: 4 });
    const other = applicant("s2", { gpa: 3 });
    const { order, decidedBy } = compareApplicants(best, other, tieBreaks);
    expect(order).toBeLessThan(0);
    expect(decidedBy).toEqual({ type: "score" });
    expect(compareApplicants(other, best, tieBreaks).order).toBeGreaterThan(0);
  });

  it("decides equal scores by the first criterion", () => {
    // GPA 3 is worth 37.5 points; so are English 9 (30) and an extracurricular 37.5 (7.5).
    const best = applicant("s1", { gpa: 3 });
    const other = applicant("s2", { gpa: 0, english: 9, extracurricular: 37.5 });
    expect(best.score).toBe(other.score);
    const { order, decidedBy } = compareApplicants(best, other, tieBreaks);
    expect(order).toBeLessThan(0);
    expect(decidedBy).toEqual({ type: "criterion", key: "gpa" });
  });

  it("goes on to the next criterion when the first is equal", () => {
    // English 6 and an extracurricular 60 are both worth 12 points.
    const best = applicant("s1", { gpa: 3, english: 6 });
    const other = applicant("s2", { gpa: 3, english: 4, extracurricular: 60 });
    expect(best.score).toBe(other.score);
    const { order, decidedBy } = compareApplicants(best, other, tieBreaks);
    expect(order).toBeLessThan(0);
    expect(decidedBy).toEqual({ type: "criterion", key: "english" });
  });

  it("favours fewer absences in a tie", () => {
    const configuration = { ...exampleConfiguration, tieBreaks: ["absences"] };
    const best = applicant("s1", { gpa: 3, absences: 2 }, { configuration });
    const other = applicant("s2", { gpa: 3, absences: 5 }, { configuration });
    const { order, decidedBy } = compareApplicants(best, other, configuration.tieBreaks);
    expect(order).toBeLessThan(0);
    expect(decidedBy).toEqual({ type: "criterion", key: "absences" });
  });

  it("leaves full equality to the draw, lowest first", () => {
    const a = applicant("s1", { gpa: 3 });
    const b = applicant("s2", { gpa: 3 });
    const { order, decidedBy } = compareApplicants(a, b, tieBreaks);
    expect(decidedBy).toEqual({ type: "draw" });
    expect(order < 0).toBe(a.draw < b.draw);
  });
});

describe("rankApplicants", () => {
  const { tieBreaks } = exampleConfiguration;
  const equalStudents = (names: string[], seed: string) =>
    names.map((id) => applicant(id, { gpa: 3 }, { seed }));

  it("gives the same order whatever the input order, without changing its input", () => {
    const applicants = equalStudents(twenty, "seed");
    const ranked = rankApplicants([...applicants].reverse(), tieBreaks);
    expect(rankApplicants(applicants, tieBreaks)).toEqual(ranked);
    expect(ids(applicants)).toEqual(twenty);
  });

  it("draws a different order from another seed", () => {
    expect(ids(rankApplicants(equalStudents(twenty, "a"), tieBreaks))).not.toEqual(
      ids(rankApplicants(equalStudents(twenty, "b"), tieBreaks)),
    );
  });

  it("keeps the order of existing students when one is added", () => {
    const before = ids(rankApplicants(equalStudents(twenty, "seed"), tieBreaks));
    const after = ids(rankApplicants(equalStudents([...twenty, "new"], "seed"), tieBreaks));
    expect(after.filter((id) => id !== "new")).toEqual(before);
  });

  it("can rank the same two students differently at two destinations", () => {
    const rankAt = (teachingLanguage: string) => {
      const destination = { ...plain, tags: { teachingLanguage: [teachingLanguage] } };
      const speaker = applicant("speaker", { gpa: 3, "language.spanish": 4 }, { destination });
      const other = applicant("other", { gpa: 3.2 }, { destination });
      return ids(rankApplicants([speaker, other], tieBreaks));
    };
    expect(rankAt("Spanish")).toEqual(["speaker", "other"]);
    expect(rankAt("English")).toEqual(["other", "speaker"]);
  });
});
