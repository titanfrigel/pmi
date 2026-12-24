import { describe, expect, it } from "vitest";
import { contentHash } from "../canonical.ts";
import type { Destination, Student } from "../input.ts";
import { evaluateStudent } from "../rules/evaluate.ts";
import { exampleConfiguration } from "../testing/configuration.ts";
import { createRandom, shuffle } from "../testing/random.ts";
import { type AssignmentInput, assignStudents, normaliseInput } from "./assign.ts";
import type { Algorithm } from "./market.ts";

const algorithms: Algorithm[] = ["gale-shapley", "boston"];

const student = (id: string, attributes: Student["attributes"], ...wishes: string[]): Student => ({
  id,
  attributes,
  wishes,
});
const destination = (id: string, change: Partial<Destination> = {}): Destination => ({
  id,
  seats: 1,
  requirements: {},
  tags: {},
  ...change,
});
const inputOf = (students: Student[], destinations: Destination[]): AssignmentInput => ({
  cohort: { id: "cohort", seed: "seed", students },
  destinations,
});

// The reference market of the algorithm tests, obtained through scores.
const reference = inputOf(
  [
    student("s1", { gpa: 4 }, "X"),
    student("s2", { gpa: 3 }, "X", "Y"),
    student("s3", { gpa: 2.5 }, "Y", "Z"),
  ],
  [destination("X"), destination("Y"), destination("Z")],
);

function assign(input: AssignmentInput, algorithm: Algorithm = "gale-shapley") {
  return assignStudents(input, exampleConfiguration, algorithm);
}
function missedBy(id: string, input: AssignmentInput, algorithm?: Algorithm) {
  return assign(input, algorithm).assignments.find((one) => one.studentId === id)?.missedWishes;
}

describe("assignStudents", () => {
  it("assigns with Gale-Shapley", () => {
    const { assignments, metrics } = assign(reference);
    expect(assignments).toMatchObject([
      { studentId: "s1", destinationId: "X", wishRank: 1, missedWishes: [] },
      { studentId: "s2", destinationId: "Y", wishRank: 2 },
      { studentId: "s3", destinationId: "Z", wishRank: 2 },
    ]);
    expect(metrics.blockingPairs).toBe(0);
  });

  it("assigns with Boston", () => {
    const { assignments, metrics } = assign(reference, "boston");
    expect(assignments).toMatchObject([
      { studentId: "s1", destinationId: "X", wishRank: 1 },
      { studentId: "s2", destinationId: null, wishRank: null },
      { studentId: "s3", destinationId: "Y", wishRank: 1 },
    ]);
    expect(metrics.blockingPairs).toBe(1);
  });

  it.each(algorithms)("counts a student without wishes as unassigned with %s", (algorithm) => {
    const { assignments, metrics } = assign(
      inputOf([student("s1", { gpa: 4 })], [destination("X")]),
      algorithm,
    );
    expect(assignments).toEqual([
      { studentId: "s1", destinationId: null, wishRank: null, missedWishes: [] },
    ]);
    expect(metrics).toMatchObject({ students: 1, unassigned: 1 });
  });

  it("draws between equal students from the cohort seed", () => {
    const winners = Array.from({ length: 20 }, (_, index) => {
      const input = inputOf(
        [student("s1", { gpa: 3 }, "X"), student("s2", { gpa: 3 }, "X")],
        [destination("X")],
      );
      input.cohort.seed = `seed ${index}`;
      return assign(input).assignments.find((one) => one.destinationId === "X")?.studentId;
    });
    expect(new Set(winners)).toEqual(new Set(["s1", "s2"]));
  });

  it("checks every destination's requirements, even one nobody wished", () => {
    const input = inputOf(reference.cohort.students, [
      ...reference.destinations,
      destination("unwished", { requirements: { "language.german": 4 } }),
    ]);
    expect(() => assign(input)).toThrow(
      expect.objectContaining({ code: "destination.undeclared_requirement" }),
    );
  });

  it("refuses invalid input and invalid configurations", () => {
    expect(() => assign(inputOf([], []))).toThrow(
      expect.objectContaining({ code: "cohort.empty" }),
    );
    expect(() =>
      assignStudents(reference, { ...exampleConfiguration, criteria: [] }, "boston"),
    ).toThrow(expect.objectContaining({ code: "rule_configuration.invalid" }));
  });

  it.each(algorithms)("gives the same result whatever the input order with %s", (algorithm) => {
    const shuffled = inputOf(
      [...reference.cohort.students].reverse(),
      [...reference.destinations].reverse(),
    );
    expect(contentHash(assign(shuffled, algorithm))).toBe(
      contentHash(assign(reference, algorithm)),
    );
    expect(normaliseInput(shuffled)).toEqual(reference);
  });
});

/** 8 students with 3 wishes among 4 destinations of 0 to 2 seats; GPAs repeat, so ties happen. */
function randomInput(seed: number): AssignmentInput {
  const random = createRandom(seed);
  const ids = ["W", "X", "Y", "Z"];
  const gpas = [1.5, 2.5, 3, 3.5, 4];
  const students = Array.from({ length: 8 }, (_, index) =>
    student(
      `s${index}`,
      { gpa: gpas[Math.floor(random() * gpas.length)] ?? 0 },
      ...shuffle(ids, random).slice(0, 3),
    ),
  );
  const seats = () => Math.floor(random() * 3);
  return inputOf(
    students,
    ids.map((id) => destination(id, { seats: seats() })),
  );
}

describe("missed wishes", () => {
  it("compares scores with the last admitted student", () => {
    expect(missedBy("s2", reference)).toEqual([
      {
        destinationId: "X",
        wishRank: 1,
        reason: {
          type: "score",
          score: 37_500,
          lastAdmittedScore: 50_000,
          decidedBy: { type: "score" },
        },
      },
    ]);
  });

  it("says when the seats were filled in an earlier round", () => {
    expect(missedBy("s2", reference, "boston")).toMatchObject([
      { destinationId: "X", reason: { type: "score" } },
      {
        destinationId: "Y",
        wishRank: 2,
        reason: { type: "earlier_round", score: 37_500, lastAdmittedScore: 31_250, round: 1 },
      },
    ]);
  });

  it("gives the round in which the last seat was filled", () => {
    // Y admits c in round 1 and b in round 2; a, better than both, arrives in round 3.
    const input = inputOf(
      [
        student("a", { gpa: 3.5 }, "X", "W", "Y"),
        student("b", { gpa: 3 }, "X", "Y"),
        student("c", { gpa: 2.5 }, "Y"),
        student("top1", { gpa: 4 }, "X"),
        student("top2", { gpa: 4 }, "W"),
      ],
      [destination("W"), destination("X"), destination("Y", { seats: 2 })],
    );
    expect(missedBy("a", input, "boston")?.at(-1)).toEqual({
      destinationId: "Y",
      wishRank: 3,
      reason: { type: "earlier_round", score: 43_750, lastAdmittedScore: 31_250, round: 2 },
    });
  });

  it("compares with the student's own round when the last seat went then", () => {
    // Y admits c in round 1 and b in round 2, when a applies too: a loses to b, not to c.
    const input = inputOf(
      [
        student("a", { gpa: 3 }, "X", "Y"),
        student("b", { gpa: 3.5 }, "X", "Y"),
        student("c", { gpa: 2.5 }, "Y"),
        student("top", { gpa: 4 }, "X"),
      ],
      [destination("X"), destination("Y", { seats: 2 })],
    );
    expect(missedBy("a", input, "boston")?.at(-1)).toEqual({
      destinationId: "Y",
      wishRank: 2,
      reason: {
        type: "same_round",
        score: 37_500,
        lastAdmittedScore: 43_750,
        round: 2,
        decidedBy: { type: "score" },
      },
    });
  });

  it.each(algorithms)("gives only true reasons on random cohorts with %s", (algorithm) => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const input = randomInput(seed);
      const { assignments } = assign(input, algorithm);
      const scoreOf = (studentId: string, destinationId: string) =>
        evaluateStudent(
          input.cohort.students.find((one) => one.id === studentId) as Student,
          input.destinations.find((one) => one.id === destinationId) as Destination,
          exampleConfiguration,
        ).score;
      for (const { studentId, missedWishes } of assignments) {
        for (const { destinationId, wishRank, reason } of missedWishes) {
          seen.add(reason.type);
          if (reason.type === "threshold" || reason.type === "no_seats") continue;
          const own = scoreOf(studentId, destinationId);
          const admitted = assignments
            .filter((one) => one.destinationId === destinationId)
            .map((one) => ({ round: one.wishRank, score: scoreOf(one.studentId, destinationId) }));
          const lowest = Math.min(...admitted.map((one) => one.score));
          const sameRound = admitted.filter((one) => one.round === wishRank);
          const label = `seed ${seed}, ${studentId} at ${destinationId}`;
          expect(reason.score, label).toBe(own);
          if (reason.type === "score") {
            expect(reason.lastAdmittedScore, label).toBe(lowest);
            expect(lowest, label).toBeGreaterThanOrEqual(own);
          } else if (reason.type === "earlier_round") {
            expect(reason.lastAdmittedScore, label).toBe(lowest);
            expect(lowest, label).toBeLessThanOrEqual(own);
            expect(reason.round, label).toBe(Math.max(...admitted.map((one) => one.round ?? 0)));
            expect(reason.round, label).toBeLessThan(wishRank);
          } else {
            expect(reason.round, label).toBe(wishRank);
            expect(reason.lastAdmittedScore, label).toBe(
              Math.min(...sameRound.map((one) => one.score)),
            );
            expect(reason.lastAdmittedScore, label).toBeGreaterThanOrEqual(own);
          }
        }
      }
    }
    const always = ["no_seats", "score", "threshold"];
    expect([...seen].sort()).toEqual(
      algorithm === "boston" ? ["earlier_round", "same_round", ...always].sort() : always,
    );
  });

  it("lists the failed thresholds, before any other reason", () => {
    const input = inputOf(
      [student("s1", { gpa: 1 }, "X")],
      [destination("X", { seats: 0, requirements: { english: 6 } })],
    );
    expect(missedBy("s1", input)).toEqual([
      {
        destinationId: "X",
        wishRank: 1,
        reason: {
          type: "threshold",
          failed: [
            { key: "gpa", value: 1, limit: 2, source: "configuration" },
            { key: "english", value: 0, limit: 6, source: "destination" },
          ],
        },
      },
    ]);
  });

  it("says when a destination offers no seats", () => {
    const input = inputOf([student("s1", { gpa: 4 }, "X")], [destination("X", { seats: 0 })]);
    expect(missedBy("s1", input)?.[0]?.reason).toEqual({ type: "no_seats" });
  });

  it("names what decided between equal scores", () => {
    const equalScores = inputOf(
      [
        student("s1", { gpa: 3 }, "X"),
        student("s2", { gpa: 2, english: 4, extracurricular: 62.5 }, "X"),
      ],
      [destination("X")],
    );
    expect(missedBy("s2", equalScores)?.[0]?.reason).toEqual({
      type: "score",
      score: 37_500,
      lastAdmittedScore: 37_500,
      decidedBy: { type: "criterion", key: "gpa" },
    });

    const twins = inputOf(
      [student("s1", { gpa: 3 }, "X"), student("s2", { gpa: 3 }, "X")],
      [destination("X")],
    );
    const missed = assign(twins).assignments.flatMap((one) => one.missedWishes);
    expect(missed).toMatchObject([{ reason: { type: "score", decidedBy: { type: "draw" } } }]);
  });

  it("leaves out wishes ranked below the one obtained", () => {
    const input = inputOf(
      [student("s1", { gpa: 4 }, "X", "Y")],
      [destination("X"), destination("Y")],
    );
    expect(missedBy("s1", input)).toEqual([]);
  });

  it.each(algorithms)("never names another student with %s", (algorithm) => {
    for (const { studentId, missedWishes } of assign(reference, algorithm).assignments) {
      for (const other of ["s1", "s2", "s3"].filter((id) => id !== studentId)) {
        expect(JSON.stringify(missedWishes)).not.toContain(`"${other}"`);
      }
    }
  });
});
