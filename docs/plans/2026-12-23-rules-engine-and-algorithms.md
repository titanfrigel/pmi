# Rules Engine and Assignment Algorithms Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Score students from versioned, data-only rule configurations, assign them with Gale-Shapley and Boston, and store runs that replay byte for byte.

**Architecture:** Everything that decides a result is pure code in `packages/domain`: configuration checks, scoring, ranking, algorithms, stability, metrics, reasons, hashing. `apps/api` adds the Zod contract, four PostgreSQL tables behind ports, and four use cases. No HTTP routes.

**Tech Stack:** TypeScript 6, Vitest, Zod 4, Drizzle ORM and drizzle-kit, PostgreSQL 18, `node:crypto`. No new dependency.

**Spec:** [docs/specs/2026-12-23-rules-engine-and-algorithms-design.md](../specs/2026-12-23-rules-engine-and-algorithms-design.md)

## Global Constraints

- No new dependency; the domain imports only itself and the Node standard library.
- Relative imports end in `.ts`. TypeScript runs with `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- Scores and normalised values are integer thousandths of a point (73.125 is `73125`).
- Ids are compared by code unit (`<`, `>`), never with `localeCompare`.
- Attribute, requirement and tag lookups use `Object.hasOwn`.
- Tests ship in the same change as the code (setup record: Tests `standard`). `pnpm check` passes before every pull request.
- Database tests need `DATABASE_URL`; without it they are skipped locally and run in CI.
- Conventional Commits, no AI attribution, no skipped hooks.

## Delivery

One pull request into `dev` each, in this order. Every one links #4; only the last commit of the last one carries `Closes #4`.

| Pull request | Branch | Tasks | Useful on its own |
|---|---|---|---|
| 1 | `feat/rules-engine` | 1–3 | Configurations score and rank students |
| 2 | `feat/assignment-algorithms` | 4–6 | Both algorithms run, compared and explained |
| 3 | `feat/assignment-runs` | 7–9 | Configurations and runs are stored and replayed |

The design and this plan ship with the first pull request: its branch starts from `docs/m3-rules-engine-design`.

When the third is merged, set #4 to "Done" on the board and leave it open until the release.

## Files

```text
packages/domain/src/
  errors.ts                     modify: add InvalidRuleConfigurationError
  input.ts                      Student, Destination, Cohort and their checks
  rules/configuration.ts        RuleConfiguration types and meaning checks
  rules/evaluate.ts             score, breakdown, thresholds
  rules/rank.ts                 order of applicants, ties, draw
  assignment/market.ts          Market, Matching, Algorithm types
  assignment/gale-shapley.ts    one algorithm each
  assignment/boston.ts
  assignment/stability.ts       blocking pairs
  assignment/metrics.ts         counts and derived rates
  assignment/reasons.ts         why a wish was missed
  assignment/assign.ts          runs the whole pipeline
  canonical.ts                  canonical JSON and SHA-256
  testing/                      seeded random, cohorts, exhaustive search, configuration fixture
apps/api/src/
  contracts/rule-configuration.ts           Zod shape
  application/ports/{rule-configurations,assignment-runs,cohort-source,clock}.ts
  application/{rule-configurations,assignment-runs}.ts
  adapters/persistence/schema/assignment.ts four tables
  adapters/persistence/{rule-configuration-store,assignment-run-store}.ts
apps/api/drizzle/                           generated migrations
data/rule-configurations/standard.json      the spec's example configuration
docs/technical/{rules-engine,algorithms,data-model}.md
docs/adr/0017-destination-dependent-ranking-and-run-snapshots.md
```

ADR number 0016 is already used by the design tokens ADR on `docs/colour-and-type`.

## Review Focus

Inputs the spec implies but does not spell out. Each has a test in the task named.

1. A student with no wishes: unassigned, no missed wishes, counted in the metrics (Task 5).
2. An attribute that is not a finite number, such as `"6.5"` or `NaN` from an import: a typed error naming the student and criterion, not a wrong score (Task 1).
3. A criterion called `constructor` or `toString`: treated as missing data, not as the object's built-in property (Task 2).
4. A destination nobody is eligible for: seats stay free and no blocking pair is reported (Task 4).
5. Two configurations saved at the same moment: consecutive version numbers, no lost save (Task 8).

---

## Pull request 1: rules engine

### Task 1: Inputs and configuration checks

**Files:**

- Create: `packages/domain/src/input.ts`, `rules/configuration.ts`, `testing/configuration.ts`
- Modify: `packages/domain/src/errors.ts`, `index.ts`, `vitest.config.ts` (exclude `src/testing/**` from coverage)
- Test: `input.test.ts`, `rules/configuration.test.ts`

**Produces:**

```ts
// input.ts
export type Student = { id: string; attributes: Record<string, number>; wishes: string[] };
export type Destination = { id: string; seats: number; requirements: Record<string, number>; tags: Record<string, string[]> };
export type Cohort = { id: string; seed: string; students: Student[] };
export function checkInput(cohort: Cohort, destinations: Destination[]): void;

// rules/configuration.ts
export type Criterion = { key: string; label: string; scale: { zeroAt: number; hundredAt: number }; default: number; weight: number; threshold?: number };
export type BonusCondition =
  | { type: "student"; criterion: string; atLeast: number }
  | { type: "destination"; tag: string; includes: string };
export type Bonus = { key: string; label: string; points: number; when: BonusCondition[] };
export type RuleConfiguration = { formatVersion: 1; criteria: Criterion[]; bonuses: Bonus[]; tieBreaks: string[] };
export function checkRuleConfiguration(configuration: RuleConfiguration): void;
export function checkRequirements(destination: Destination, configuration: RuleConfiguration): void;

// errors.ts
export type ConfigurationIssue = { path: string; message: string }; // path like "criteria.2.key"
export class InvalidRuleConfigurationError extends DomainError { readonly issues: ConfigurationIssue[] } // code "rule_configuration.invalid"
```

- [ ] **Step 1: Tests for `checkInput`**, one per `DomainError` code: `cohort.empty`, `student.duplicate`, `destination.duplicate`, `destination.invalid_seats` (for `-1` and `1.5`), `wish.duplicate`, `wish.unknown_destination`, `attribute.invalid` (for `NaN` and for `"6.5"` cast to a number; the message contains the student id and the criterion). Valid input with 0 seats and with an empty wish list does not throw.
- [ ] **Step 2: Tests for `checkRuleConfiguration`.** The fixture `exampleConfiguration` in `testing/configuration.ts` holds the spec example's `gpa`, `english`, `extracurricular`, `absences` and `language.spanish` criteria, its bonus and its ties, and passes. Each change below gives exactly this issue path:

| Change | Path |
|---|---|
| Second criterion renamed to `gpa` | `criteria.1.key` |
| Two bonuses with the same key | `bonuses.1.key` |
| `zeroAt` equal to `hundredAt` in the first criterion | `criteria.0.scale` |
| All weights 0 | `criteria` |
| Bonus condition on criterion `unknown` | `bonuses.0.when.0.criterion` |
| Tie on `unknown` | `tieBreaks.0` |
| `gpa` twice in the ties | `tieBreaks.1` |

  One more test breaks two rules at once and expects both issues.

- [ ] **Step 3: Test for `checkRequirements`:** a requirement on `language.german`, absent from the configuration, throws `destination.undeclared_requirement` with the destination id and the key in the message.
- [ ] **Step 4: Implement, and export the types and functions from `index.ts`.**
- [ ] **Step 5: Run** `pnpm --filter @pmi/domain test`. Expected: all pass.
- [ ] **Step 6: Commit** `feat(domain): add rule configurations and input checks`.

### Task 2: Scoring

**Files:** create `packages/domain/src/rules/evaluate.ts`, `rules/evaluate.test.ts`; modify `index.ts`.

**Consumes:** Task 1 types. **Produces:**

```ts
export type FailedThreshold = { key: string; value: number; limit: number; source: "configuration" | "destination" };
export type Evaluation = {
  studentId: string; destinationId: string; eligible: boolean; score: number;
  criteria: { key: string; value: number; defaulted: boolean; normalised: number; weight: number }[];
  bonuses: { key: string; points: number }[];
  failedThresholds: FailedThreshold[];
};
export function evaluateStudent(student: Student, destination: Destination, configuration: RuleConfiguration): Evaluation;
```

- [ ] **Step 1: Tests**, using `exampleConfiguration`:
  - `gpa` 3, `english` 6.5, `extracurricular` 60 normalise to 75000, 50000 and 60000, and score `64500`.
  - The same student with `language.spanish` 3 scores `69500` at a destination tagged `teachingLanguage: ["Spanish"]` and `64500` at one tagged `["English"]`.
  - Values beyond the scale are cut: `gpa` 5 gives 100000, `english` 3 gives 0.
  - Lower is better: `absences` 0, 10 and 20 give 100000, 50000 and 0.
  - A missing attribute uses the default and is marked `defaulted: true`; with a criterion keyed `constructor`, a student without it also gets the default.
  - Thresholds: `gpa` configuration 2 and destination 3 make 3 pass and 2.9 fail with `{ limit: 3, source: "destination" }`; with destination 1.5, 1.9 fails with `{ limit: 2, source: "configuration" }`; for `absences` 30 and destination 10, 11 fails with limit 10.
  - When both limits are equal, the source is `"configuration"`.
  - An ineligible student still has a score and a full breakdown.
  - Adding a `personal-project` criterion (scale 0 to 20, weight 10) to a copy of the configuration changes the score of a student who has the attribute; one without it is still scored.
- [ ] **Step 2: Implement.** `normalised = Math.round(clamp((value - zeroAt) / (hundredAt - zeroAt), 0, 1) * 100_000)`; `score = Math.round(sum(weight * normalised) / sum(weight)) + 1000 * sum(points)`. Call `checkRequirements` first.
- [ ] **Step 3: Run** `pnpm --filter @pmi/domain test`. Expected: all pass.
- [ ] **Step 4: Commit** `feat(domain): score students with a per-criterion breakdown`.

### Task 3: Ranking, documentation and ADR

**Files:** create `packages/domain/src/rules/rank.ts`, `rules/rank.test.ts`, `data/rule-configurations/standard.json`, `docs/technical/rules-engine.md`, the ADR; modify `index.ts`, `docs/technical/index.md`, `docs/adr/README.md`, `docs/.vitepress/config.ts`, `docs/product/requirements.md`, `data/README.md`.

**Produces:**

```ts
export type Applicant = { studentId: string; score: number; tieValues: number[]; draw: string };
export type DecidedBy = { type: "score" } | { type: "criterion"; key: string } | { type: "draw" };
export function toApplicant(evaluation: Evaluation, configuration: RuleConfiguration, seed: string): Applicant;
export function compareApplicants(a: Applicant, b: Applicant, tieBreaks: string[]): { order: number; decidedBy: DecidedBy }; // order < 0: a first
export function rankApplicants(applicants: Applicant[], tieBreaks: string[]): Applicant[]; // best first, new array
```

`draw` is the hexadecimal SHA-256 of `JSON.stringify([seed, studentId])`, lowest first. `tieValues` follow `tieBreaks` and are negated for "lower is better" criteria, so higher always wins.

- [ ] **Step 1: Tests:** higher score first (`decidedBy` score); equal scores decided by `gpa`, then by `english`; a tie on `absences` favours fewer; full equality decided by the draw; the same seed gives the same order whatever the input order; among 20 equal students, two seeds give different orders; adding a student leaves the relative order of the others unchanged; the Spanish bonus reverses two students between a Spanish-taught and an English-taught destination.
- [ ] **Step 2: Implement and run** `pnpm --filter @pmi/domain test`. Expected: all pass.
- [ ] **Step 3: Documentation.**
  - `standard.json`: the spec's example, complete.
  - `rules-engine.md`: the format field by field with the commented example, how a score is computed (the 64.5 example from Task 2), and how to add a criterion. Link it from the sidebar and the technical index.
  - ADR 0017, from the ADR template: destination-dependent bonuses with shared weights, and input snapshots with an engine version. Options and reasons come from the spec's approaches table. Add it to the index.
  - Requirements: FR-7 adds a level per local language; FR-20 adds "the seats were filled in an earlier round" and "no seats offered". `data/README.md`: list the new file.
- [ ] **Step 4: Run** `pnpm check` and `pnpm docs:build`. Expected: exit 0 for both.
- [ ] **Step 5: Commit** `feat(domain): rank applicants with ties and a seeded draw`, then open pull request 1.

---

## Pull request 2: algorithms

### Task 4: Gale-Shapley, Boston and the stability check

**Files:** create in `packages/domain/src/`: `assignment/{market,gale-shapley,boston,stability}.ts`, `testing/{random,exhaustive}.ts`; test `assignment/{gale-shapley,boston,stability}.test.ts`.

**Produces:**

```ts
// market.ts
export type Algorithm = "gale-shapley" | "boston";
export type Market = {
  wishes: ReadonlyMap<string, readonly string[]>;   // every wish, eligible or not, best first
  rankings: ReadonlyMap<string, readonly string[]>; // every destination, eligible applicants only, best first
  seats: ReadonlyMap<string, number>;
};
export type Matching = ReadonlyMap<string, string | null>; // every student

export function galeShapley(market: Market): Matching;
export function boston(market: Market): Matching;
export function findBlockingPairs(market: Market, matching: Matching): { studentId: string; destinationId: string }[];

// testing
export function createRandom(seed: number): () => number;            // mulberry32, [0, 1)
export function allMatchings(market: Market): Matching[];            // every one within seats, wishes and eligibility
export function stableMatchings(market: Market): Matching[];         // filters allMatchings with its own stability test
```

The reference market used in Tasks 4 and 5 has one seat each in X, Y and Z:

| Student | Wishes | | Destination | Ranking |
|---|---|---|---|---|
| s1 | X | | X | s1, s2 |
| s2 | X, Y | | Y | s2, s3 |
| s3 | Y, Z | | Z | s3 |

- [ ] **Step 1: Tests on the reference market.** Gale-Shapley gives s1 X, s2 Y, s3 Z and no blocking pair. Boston gives s1 X, s2 nothing, s3 Y and the single blocking pair (s2, Y).
- [ ] **Step 2: More cases.**
  - Boston: a student whose first wish is ineligible loses their second to a lower-ranked student who wished it first.
  - Both: 0 seats admits nobody; two seats admit the two best; an empty ranking leaves seats free with no blocking pair.
  - Stability checker: a student left out of a destination with a free seat is a blocking pair; a destination where the student is not eligible never is.
- [ ] **Step 3: Random comparison.** For 300 seeds, build a market of 1–4 students, 1–3 destinations, 0–2 seats, random wishes and random rankings with some ineligible. The Gale-Shapley matching is among `stableMatchings`, over `allMatchings`, `findBlockingPairs` is empty exactly for the stable ones, and no stable matching gives any student a better wish.
- [ ] **Step 4: Implement.** `stability.ts` imports only types from `market.ts`; `exhaustive.ts` does not import `stability.ts`.
- [ ] **Step 5: Run** `pnpm --filter @pmi/domain test`. Expected: all pass.
- [ ] **Step 6: Commit** `feat(domain): add gale-shapley, boston and the stability check`.

### Task 5: Metrics, reasons and the complete assignment

**Files:** create `packages/domain/src/assignment/{metrics,reasons,assign}.ts`, `canonical.ts` and their tests; modify `index.ts`.

**Produces:**

```ts
// metrics.ts
export type RunMetrics = { students: number; firstWish: number; unassigned: number; wishRankSum: number; blockingPairs: number };
export function deriveRates(metrics: RunMetrics): { firstWishRate: number; unassignedRate: number; meanRank: number | null };

// reasons.ts
export type MissedWishReason =
  | { type: "threshold"; failed: FailedThreshold[] }
  | { type: "no_seats" }
  | { type: "score"; score: number; lastAdmittedScore: number; decidedBy: DecidedBy }
  | { type: "earlier_round"; score: number; lastAdmittedScore: number; round: number };
export type MissedWish = { destinationId: string; wishRank: number; reason: MissedWishReason }; // wishRank starts at 1

// assign.ts
export const ENGINE_VERSION = 1;
export type AssignmentInput = { cohort: Cohort; destinations: Destination[] };
export type StudentAssignment = { studentId: string; destinationId: string | null; wishRank: number | null; missedWishes: MissedWish[] };
export type AssignmentResult = { assignments: StudentAssignment[]; metrics: RunMetrics }; // assignments sorted by student id
export function assignStudents(input: AssignmentInput, configuration: RuleConfiguration, algorithm: Algorithm): AssignmentResult;
export function normaliseInput(input: AssignmentInput): AssignmentInput; // students and destinations sorted by id

// canonical.ts
export function canonicalJson(value: unknown): string; // object keys sorted at every level, array order kept
export function contentHash(value: unknown): string;   // hexadecimal SHA-256 of canonicalJson
```

Reasons are tested in this order: `threshold`, `no_seats`, then `earlier_round` when the student ranks above the last admitted, else `score`. The last admitted student is the lowest-ranked one admitted; `round` is the highest position of the destination in the admitted students' wishes.

- [ ] **Step 1: Metrics tests** on the reference market: Gale-Shapley `{ students: 3, firstWish: 1, unassigned: 0, wishRankSum: 5, blockingPairs: 0 }`; Boston `{ students: 3, firstWish: 2, unassigned: 1, wishRankSum: 2, blockingPairs: 1 }`. `meanRank` is `null` when nobody is assigned.
- [ ] **Step 2: Reason tests**, one per type. With Boston on the reference market, s2 misses X by `score` and Y by `earlier_round` with `round: 1`. Equal scores report the criterion or the draw. Wishes ranked below the one obtained are not listed. No reason contains another student's id.
- [ ] **Step 3: `assignStudents` tests** with students and destinations built to reproduce the reference market through scores: same matchings as Task 4; a student without wishes is unassigned with no missed wishes; an undeclared requirement on a destination nobody wished still throws; invalid input and invalid configurations throw before scoring.
- [ ] **Step 4: Replay tests:** shuffled students and destinations give the same `contentHash` of the result; `canonicalJson` ignores key order and keeps array order; parsing and re-serialising the JSON does not change the hash.
- [ ] **Step 5: Implement and run** `pnpm --filter @pmi/domain test`. Expected: all pass.
- [ ] **Step 6: Commit** `feat(domain): assign a cohort with metrics and reasons`.

### Task 6: Performance, pinned result and comparison

**Files:** create `packages/domain/src/testing/cohorts.ts`, `assignment/{performance,engine-version}.test.ts`, `docs/technical/algorithms.md`; modify `docs/technical/index.md`, `docs/.vitepress/config.ts`.

**Produces:** `buildInput(options: { seed: number; students: number; destinations: number; scenario: "balanced" | "oversubscribed" }): AssignmentInput`. Seats are 3 to 20 per destination and total 1.1 seats per student; more selective destinations have fewer seats and higher requirements. Students have five wishes: uniform when balanced, 70% of them among 10 destinations when oversubscribed.

- [ ] **Step 1: Performance test:** for each scenario and algorithm, 1,000 students and 100 destinations finish `assignStudents` in under 5,000 ms, Gale-Shapley has 0 blocking pairs, and one line is logged with scenario, algorithm, milliseconds and derived rates. In the oversubscribed scenario the two algorithms give different results.
- [ ] **Step 2: Pinned result:** `engine-version.test.ts` holds `const pinned: Record<number, string>` with the `contentHash` for `ENGINE_VERSION`, from the balanced scenario with 50 students, 10 destinations, seed 1, both algorithms hashed together. Take the value from the first run once every other test passes. The failure message says to raise `ENGINE_VERSION` and add an entry, never to edit an existing one.
- [ ] **Step 3: Run** `pnpm --filter @pmi/domain test`. Expected: all pass, four measurement lines in the output.
- [ ] **Step 4: `algorithms.md`:** principle and complexity of each algorithm, the reference market worked through, the stability check, the protocol (scenarios, seed, machine), and a results table with the CI runner's times and the four FR-14 metrics. State that the cohorts are synthetic and that the generated cohort replaces them in M2.
- [ ] **Step 5: Run** `pnpm check` and `pnpm docs:build`. Expected: exit 0 for both.
- [ ] **Step 6: Commit** `feat(domain): compare the algorithms on 1,000 students`, then open pull request 2. Copy the times from its CI log into the table before review.

---

## Pull request 3: storage and use cases

### Task 7: Configuration contract

**Files:** create `apps/api/src/contracts/rule-configuration.ts` and its test; modify `docs/architecture/overview.md` (section 10: contracts depend on Zod and the domain; adapters may use them).

**Produces:** `ruleConfigurationSchema` (Zod) and `parseRuleConfiguration(document: unknown): RuleConfiguration`. Parsing throws `InvalidRuleConfigurationError` with dotted paths, for shape and meaning alike, so callers handle one error.

Shape: strict objects everywhere; `formatVersion` is literally 1; keys match `^[a-z][a-z0-9.-]*$`; labels have 1 to 100 characters; `weight` is an integer from 0 to 100; `points` is an integer from 1 to 100; at least one criterion; every bonus has at least one condition; `threshold` may be absent but not `undefined` or `null` (`exactOptional`).

- [ ] **Step 1: Tests:** `data/rule-configurations/standard.json` parses and is returned unchanged; an unknown field, weight 101, weight 1.5, points 0, an uppercase key, a missing `default` and a `null` threshold are each rejected with the right path; a duplicate criterion key is reported by the same error class.
- [ ] **Step 2: Implement and run** `pnpm --filter @pmi/api test`. Expected: all pass.
- [ ] **Step 3: Run** `pnpm layers`. Expected: no violations.
- [ ] **Step 4: Commit** `feat(api): validate rule configuration documents`.

### Task 8: Tables and stores

**Files:** create the two ports, `schema/assignment.ts`, the two stores, `assignment-stores.integration.test.ts`, the generated migrations, `docs/technical/data-model.md`; modify `schema/index.ts`, `docs/technical/index.md`, `docs/.vitepress/config.ts`.

**Produces:**

```ts
// ports/rule-configurations.ts
export type RuleConfigurationVersion = { id: string; configurationId: string; version: number; document: RuleConfiguration; createdAt: Date };
export type RuleConfigurationStore = {
  create(name: string, document: RuleConfiguration): Promise<RuleConfigurationVersion>; // version 1
  addVersion(configurationId: string, document: RuleConfiguration): Promise<RuleConfigurationVersion | null>; // null: unknown configuration
  getVersion(versionId: string): Promise<RuleConfigurationVersion | null>;
};

// ports/assignment-runs.ts
export type NewAssignmentRun = {
  configurationVersionId: string; input: AssignmentInput; inputHash: string; algorithm: Algorithm;
  engineVersion: number; result: AssignmentResult; resultHash: string; durationMs: number;
};
export type AssignmentRun = NewAssignmentRun & { id: string; createdAt: Date };
export type AssignmentRunStore = { save(run: NewAssignmentRun): Promise<AssignmentRun>; get(runId: string): Promise<AssignmentRun | null> };

// adapters/persistence
export function createRuleConfigurationStore(db: NodePgDatabase): RuleConfigurationStore;
export function createAssignmentRunStore(db: NodePgDatabase): AssignmentRunStore;
```

| Table | Columns |
|---|---|
| `rule_configurations` | `id` uuid key, `name` text, `created_at` timestamptz |
| `rule_configuration_versions` | `id` uuid key, `configuration_id` foreign key, `version` integer, `document` jsonb, `created_at`; unique (`configuration_id`, `version`) |
| `assignment_inputs` | `hash` text key, `document` jsonb, `created_at` |
| `assignment_runs` | `id` uuid key, `configuration_version_id` and `input_hash` foreign keys, `algorithm` text with a check on the two values, `engine_version` integer, `assignments` jsonb, `metrics` jsonb, `result_hash` text, `duration_ms` double precision, `created_at` |

- [ ] **Step 1: Schema and migrations.** `pnpm --filter @pmi/api db:generate --name assignment_runs`, then `pnpm --filter @pmi/api db:generate --custom --name immutable_rows`. The second creates a function `refuse_change()` that raises `'% rows are immutable'` with the table name, and a `before update or delete` row trigger on `rule_configuration_versions`, `assignment_inputs` and `assignment_runs`.
- [ ] **Step 2: Integration tests** in one file, skipped without `DATABASE_URL`, with `runMigrations` in `beforeAll`. Each test creates its own configuration, so leftover rows do not matter:
  - A configuration and a run read back equal to what was saved, decimals included.
  - Ten simultaneous `addVersion` calls give versions 2 to 11, each once.
  - `addVersion` on an unknown id returns `null`.
  - Two runs on the same input leave one row in `assignment_inputs`.
  - `update` and `delete` on each of the three tables are refused.
- [ ] **Step 3: Implement the stores.** `addVersion` locks the `rule_configurations` row with `for update` in a transaction, then inserts the highest version plus one. `save` inserts the input with `on conflict do nothing` and the run in one transaction.
- [ ] **Step 4: Run** `pnpm --filter @pmi/api test` with `DATABASE_URL` set. Expected: all pass, none skipped. If no local database is available, the pull request's CI run is the check.
- [ ] **Step 5: `data-model.md`:** the four tables, every field, and the immutability rule. Link it from the sidebar and the technical index.
- [ ] **Step 6: Commit** `feat(api): store rule configurations and assignment runs`.

### Task 9: Use cases

**Files:** create `application/ports/{cohort-source,clock}.ts`, `application/{rule-configurations,assignment-runs}.ts` and their tests; modify `assignment-stores.integration.test.ts`.

**Consumes:** Tasks 5 and 8. **Produces:**

```ts
export type CohortSource = { load(cohortId: string): Promise<AssignmentInput | null> };
export type Clock = { now(): number }; // milliseconds, monotonic

export function createRuleConfiguration(deps: { configurations: RuleConfigurationStore }, command: { name: string; document: RuleConfiguration }): Promise<RuleConfigurationVersion>;
export function addRuleConfigurationVersion(deps: { configurations: RuleConfigurationStore }, command: { configurationId: string; document: RuleConfiguration }): Promise<RuleConfigurationVersion>;
export function runAssignment(deps: { configurations: RuleConfigurationStore; runs: AssignmentRunStore; cohorts: CohortSource; clock: Clock }, command: { configurationVersionId: string; cohortId: string; algorithm: Algorithm }): Promise<AssignmentRun>;
export function replayRun(deps: { configurations: RuleConfigurationStore; runs: AssignmentRunStore }, runId: string): Promise<{ matches: boolean; storedHash: string; replayedHash: string; storedEngineVersion: number; currentEngineVersion: number }>;
```

Unknown ids throw `DomainError` with `rule_configuration.not_found`, `rule_configuration_version.not_found`, `cohort.not_found` or `assignment_run.not_found`. The M4 routes map these to 404.

- [ ] **Step 1: Unit tests** with in-memory stores and a fake clock: an invalid document is never stored; a run stores the normalised input, both hashes, `ENGINE_VERSION` and the clock's difference as duration; the duration does not affect the result hash; replay matches; replay of a run whose stored hash was altered reports `matches: false`; each unknown id throws its code.
- [ ] **Step 2: Integration test:** save a run, change the seats in the object returned by the cohort source, replay from PostgreSQL: `matches` is `true`.
- [ ] **Step 3: Implement.** The clock is read right before and right after `assignStudents`, with no database call between.
- [ ] **Step 4: Update the simulation sequence** in `docs/architecture/overview.md` section 4 to show the input snapshot and the result hash.
- [ ] **Step 5: Run** `pnpm check`, `pnpm build` and `pnpm docs:build`. Expected: exit 0 for all.
- [ ] **Step 6: Commit** `feat(api): run and replay assignments`, with the footer `Closes #4`, then open pull request 3.
