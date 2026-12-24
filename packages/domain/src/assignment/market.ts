export type Algorithm = "gale-shapley" | "boston";

/** What an algorithm needs; every id used in one map exists in the others. */
export type Market = {
  /** Every student's wishes, eligible or not, best first. */
  wishes: ReadonlyMap<string, readonly string[]>;
  /** Every destination's eligible applicants, best first. */
  rankings: ReadonlyMap<string, readonly string[]>;
  seats: ReadonlyMap<string, number>;
};

/** Every student, with their destination or null. */
export type Matching = ReadonlyMap<string, string | null>;
