import { DomainError } from "./errors.ts";

/** Attributes are keyed by criterion; wishes are destination ids, best first. */
export type Student = { id: string; attributes: Record<string, number>; wishes: string[] };

/** Requirements are keyed by criterion; tags describe the destination for bonuses. */
export type Destination = {
  id: string;
  seats: number;
  requirements: Record<string, number>;
  tags: Record<string, string[]>;
};

/** The seed decides the draw between students who are equal on everything else. */
export type Cohort = { id: string; seed: string; students: Student[] };

/** Throws a `DomainError` on the first problem that would make an assignment meaningless. */
export function checkInput(cohort: Cohort, destinations: Destination[]): void {
  if (cohort.students.length === 0) {
    throw new DomainError("cohort.empty", `Cohort ${cohort.id} has no students.`);
  }
  const destinationIds = checkDestinations(destinations);
  const studentIds = new Set<string>();
  for (const student of cohort.students) {
    if (studentIds.has(student.id)) {
      throw new DomainError("student.duplicate", `Student ${student.id} appears twice.`);
    }
    studentIds.add(student.id);
    checkStudent(student, destinationIds);
  }
}

function checkDestinations(destinations: Destination[]): Set<string> {
  const ids = new Set<string>();
  for (const { id, seats, requirements } of destinations) {
    if (ids.has(id)) {
      throw new DomainError("destination.duplicate", `Destination ${id} appears twice.`);
    }
    ids.add(id);
    if (!Number.isInteger(seats) || seats < 0) {
      throw new DomainError(
        "destination.invalid_seats",
        `Destination ${id} must offer a whole number of seats, 0 or more; got ${seats}.`,
      );
    }
    for (const [criterion, limit] of Object.entries(requirements)) {
      if (!Number.isFinite(limit)) {
        throw new DomainError(
          "requirement.invalid",
          `Destination ${id} has a requirement on ${criterion} that is not a number.`,
        );
      }
    }
  }
  return ids;
}

function checkStudent({ id, attributes, wishes }: Student, destinationIds: Set<string>): void {
  for (const [criterion, value] of Object.entries(attributes)) {
    if (!Number.isFinite(value)) {
      throw new DomainError(
        "attribute.invalid",
        `Student ${id} has a value for ${criterion} that is not a number.`,
      );
    }
  }
  const seen = new Set<string>();
  for (const wish of wishes) {
    if (seen.has(wish)) {
      throw new DomainError("wish.duplicate", `Student ${id} wished ${wish} twice.`);
    }
    seen.add(wish);
    if (!destinationIds.has(wish)) {
      throw new DomainError(
        "wish.unknown_destination",
        `Student ${id} wished ${wish}, which is not a destination.`,
      );
    }
  }
}
