import { describe, expect, it } from "vitest";
import { DomainError } from "./errors.ts";
import { type Cohort, checkInput, type Destination, type Student } from "./input.ts";

const student = (id: string, change: Partial<Student> = {}): Student => ({
  id,
  attributes: { gpa: 3 },
  wishes: [],
  ...change,
});
const destination = (id: string, change: Partial<Destination> = {}): Destination => ({
  id,
  seats: 1,
  requirements: {},
  tags: {},
  ...change,
});
const cohort = (...students: Student[]): Cohort => ({ id: "cohort", seed: "seed", students });

function errorOf(action: () => void): DomainError {
  try {
    action();
  } catch (error) {
    if (error instanceof DomainError) return error;
    throw error;
  }
  throw new Error("Expected a DomainError.");
}

describe("checkInput", () => {
  it("accepts a destination without seats and a student without wishes", () => {
    const students = [student("s1", { wishes: ["x", "y"] }), student("s2")];
    expect(() =>
      checkInput(cohort(...students), [destination("x", { seats: 0 }), destination("y")]),
    ).not.toThrow();
  });

  it.each<[string, Cohort, Destination[]]>([
    ["cohort.empty", cohort(), [destination("x")]],
    ["student.duplicate", cohort(student("s1"), student("s1")), []],
    ["destination.duplicate", cohort(student("s1")), [destination("x"), destination("x")]],
    ["destination.invalid_seats", cohort(student("s1")), [destination("x", { seats: -1 })]],
    ["destination.invalid_seats", cohort(student("s1")), [destination("x", { seats: 1.5 })]],
    ["wish.duplicate", cohort(student("s1", { wishes: ["x", "x"] })), [destination("x")]],
    ["wish.unknown_destination", cohort(student("s1", { wishes: ["y"] })), [destination("x")]],
  ])("rejects %s", (code, invalidCohort, destinations) => {
    expect(errorOf(() => checkInput(invalidCohort, destinations)).code).toBe(code);
  });

  it.each([Number.NaN, "6.5" as unknown as number])(
    "rejects the attribute value %j and names the student and the criterion",
    (value) => {
      const error = errorOf(() =>
        checkInput(cohort(student("s1", { attributes: { english: value } })), []),
      );
      expect(error.code).toBe("attribute.invalid");
      expect(error.message).toContain("s1");
      expect(error.message).toContain("english");
    },
  );

  it("rejects a requirement that is not a finite number", () => {
    const error = errorOf(() =>
      checkInput(cohort(student("s1")), [destination("x", { requirements: { gpa: Number.NaN } })]),
    );
    expect(error.code).toBe("requirement.invalid");
    expect(error.message).toContain("x");
    expect(error.message).toContain("gpa");
  });
});
