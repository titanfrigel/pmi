import type { AssignmentInput } from "../assignment/assign.ts";
import type { Destination, Student } from "../input.ts";
import { createRandom } from "./random.ts";

type CohortOptions = {
  seed: number;
  students: number;
  destinations: number;
  /** Wishes are uniform when balanced; 70% go to 10 popular destinations when oversubscribed. */
  scenario: "balanced" | "oversubscribed";
};

const wishesPerStudent = 5;
const popularDestinations = 10;
const popularShare = 0.7;

/**
 * A synthetic cohort for tests and measurements, for `exampleConfiguration`. Uses only exact
 * arithmetic, no `Math.log` or `Math.cos`, so that every platform builds the same cohort.
 */
export function buildInput(options: CohortOptions): AssignmentInput {
  const random = createRandom(options.seed);
  const destinations = buildDestinations(options, random);
  const students = Array.from({ length: options.students }, (_, index) =>
    buildStudent(`s${index}`, destinations, options.scenario, random),
  );
  return {
    cohort: { id: `synthetic-${options.scenario}`, seed: String(options.seed), students },
    destinations,
  };
}

/** From the most selective, with the fewest seats, to the least. */
function buildDestinations(options: CohortOptions, random: () => number): Destination[] {
  const { students, destinations: count } = options;
  return seatPlan(count, Math.round(students * 1.1)).map((seats, index) => {
    const selectivity = 1 - index / count;
    const isSpanish = random() < 0.12;
    const requirements: Destination["requirements"] = {
      gpa: round(2 + 1.5 * selectivity, 1),
      english: Math.round((5 + 2 * selectivity) * 2) / 2,
    };
    if (isSpanish) requirements["language.spanish"] = 4;
    return {
      id: `d${index}`,
      seats,
      requirements,
      tags: { teachingLanguage: [isSpanish ? "Spanish" : "English"] },
    };
  });
}

/** 3 to 20 seats per destination, increasing, adjusted one by one to reach the total. */
function seatPlan(count: number, total: number): number[] {
  const seats = Array.from({ length: count }, (_, index) => 3 + Math.round((17 * index) / count));
  const target = Math.min(Math.max(total, 3 * count), 20 * count);
  let missing = target - seats.reduce((sum, own) => sum + own, 0);
  for (let index = 0; missing !== 0; index = (index + 1) % count) {
    const step = Math.sign(missing);
    const next = (seats[index] ?? 0) + step;
    if (next < 3 || next > 20) continue;
    seats[index] = next;
    missing -= step;
  }
  return seats.sort((a, b) => a - b);
}

function buildStudent(
  id: string,
  destinations: Destination[],
  scenario: CohortOptions["scenario"],
  random: () => number,
): Student {
  // The mean of three draws gathers values around the middle, like real marks.
  const bell = () => (random() + random() + random()) / 3;
  const attributes = {
    gpa: round(1.6 + 2.4 * bell(), 2),
    english: Math.round((4.5 + 4.5 * bell()) * 2) / 2,
    extracurricular: Math.round(100 * bell()),
    absences: Math.floor(35 * random() * random()),
    "language.spanish": random() < 0.25 ? 1 + Math.floor(6 * random()) : 0,
  };
  // Spread over all levels of selectivity: competition should decide, not only the thresholds.
  const every = Math.max(1, Math.floor(destinations.length / popularDestinations));
  const popular = destinations.filter((_, index) => index % every === 0);
  const wishes = new Set<string>();
  while (wishes.size < Math.min(wishesPerStudent, destinations.length)) {
    const pool = scenario === "oversubscribed" && random() < popularShare ? popular : destinations;
    const wish = pool[Math.floor(random() * pool.length)];
    if (wish) wishes.add(wish.id);
  }
  return { id, attributes, wishes: [...wishes] };
}

function round(value: number, decimals: number): number {
  return Math.round(value * 10 ** decimals) / 10 ** decimals;
}
