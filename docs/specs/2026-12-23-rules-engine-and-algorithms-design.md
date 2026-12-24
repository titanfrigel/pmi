# Rules engine and assignment algorithms: design

- Date: 2026-12-23
- Status: approved on 2026-12-23
- Issue: [#4 (M3)](https://github.com/titanfrigel/pmi/issues/4), due 2027-01-08
- Requirements: FR-10 to FR-15, NFR-1, NFR-6; prepares FR-20 and FR-22 to FR-25 ([requirements](../product/requirements.md))
- Decisions it builds on: [ADR 0011](../adr/0011-rules-engine-representation.md), [ADR 0012](../adr/0012-assignment-algorithms.md), [ADR 0014](../adr/0014-architecture-style.md)

Lines marked **(call)** are choices made while writing this document, not discussed before. Check those first.

## Intent

The administration changes how students are ranked without a developer, compares two algorithms on the same cohort, and can prove how any result was reached. A student who missed a wish gets the actual reason.

### Goals

- Score each student for each wished destination from a versioned configuration, with a per-criterion breakdown.
- Assign with Gale-Shapley and with Boston, check stability automatically, and report the FR-14 metrics.
- Replay any stored run and get a byte-identical result.
- Add a criterion by changing data only.

### Non-goals

- HTTP routes and screens: they come with login (M2) and the admin area (M4).
- The student generator, the student and destination tables, and the demo data (M2).
- Weights per destination, and any third algorithm.
- Placing students who obtain none of their wishes: they stay unassigned and are counted.

### What would make this a failure

- Both algorithms always give the same result, so the comparison says nothing.
- An old run can no longer be explained because a destination or the code changed since.

## Approaches

| Decision | Options | Picked |
|---|---|---|
| How destinations rank students | (A) shared weights, plus bonuses that can depend on the destination; (B) one global score; (C) weights per destination | A. With B, every destination has the same ranking and Gale-Shapley gives the same result as serving students in score order. C means 100 sets of weights to maintain and explain |
| Where elimination thresholds come from | (A) destination requirements and configuration minimums, the stricter applies; (B) configuration only; (C) destinations only | A. B ignores the dataset's minimums; C does not meet FR-10 |
| How far M3 goes | (A) domain, storage and use cases, without routes; (B) domain only; (C) everything including routes | A. B leaves FR-12 unfinished; C waits for login, since admin routes must not be public |

## Inputs

All attribute values are numbers. This keeps criteria, thresholds and ties uniform.

```ts
type Student = {
  id: string;
  attributes: Record<string, number>; // keyed by criterion, for example { gpa: 3.2, english: 6.5 }
  wishes: string[];                   // destination ids, best first, no duplicates
};

type Destination = {
  id: string;
  seats: number;                        // integer, 0 or more
  requirements: Record<string, number>; // keyed by criterion, for example { gpa: 3.0, english: 6.5 }
  tags: Record<string, string[]>;       // for example { teachingLanguage: ["Spanish"] }
};

type Cohort = { id: string; seed: string; students: Student[] };
```

- The engine accepts any number of distinct wishes; the "exactly five" rule belongs to wish submission (FR-19). **(call)**
- Duplicate ids, duplicate wishes, unknown destinations, invalid seats and an empty cohort raise a typed `DomainError`.

### What M2 has to provide

- **English:** one number on the IELTS scale. TOEIC scores are converted before they reach the engine, with the equivalences in [`data/README.md`](https://github.com/titanfrigel/pmi/blob/dev/data/README.md). **(call)**
- **Local languages:** 18 of the 100 destinations require a local-language level. Students therefore need a level per language, as attributes such as `language.spanish`, with CEFR levels numbered A1 = 1 to C2 = 6 and 0 for none. FR-7 does not list this, so the generator must add it, or no student is eligible for those 18 destinations. **(call)**

## Rule configuration

A configuration is one JSON document. This example is complete and valid.

```json
{
  "formatVersion": 1,
  "criteria": [
    { "key": "gpa", "label": "GPA", "scale": { "zeroAt": 0, "hundredAt": 4 }, "default": 0, "weight": 50, "threshold": 2 },
    { "key": "english", "label": "English (IELTS)", "scale": { "zeroAt": 4, "hundredAt": 9 }, "default": 0, "weight": 30 },
    { "key": "extracurricular", "label": "Extracurricular", "scale": { "zeroAt": 0, "hundredAt": 100 }, "default": 0, "weight": 20 },
    { "key": "absences", "label": "Absences", "scale": { "zeroAt": 20, "hundredAt": 0 }, "default": 0, "weight": 0, "threshold": 30 },
    { "key": "language.spanish", "label": "Spanish level", "scale": { "zeroAt": 0, "hundredAt": 6 }, "default": 0, "weight": 0 },
    { "key": "language.portuguese", "label": "Portuguese level", "scale": { "zeroAt": 0, "hundredAt": 6 }, "default": 0, "weight": 0 },
    { "key": "language.french", "label": "French level", "scale": { "zeroAt": 0, "hundredAt": 6 }, "default": 0, "weight": 0 },
    { "key": "language.catalan", "label": "Catalan level", "scale": { "zeroAt": 0, "hundredAt": 6 }, "default": 0, "weight": 0 }
  ],
  "bonuses": [
    {
      "key": "speaks-spanish",
      "label": "C1 Spanish where courses are taught in Spanish",
      "points": 5,
      "when": [
        { "type": "student", "criterion": "language.spanish", "atLeast": 5 },
        { "type": "destination", "tag": "teachingLanguage", "includes": "Spanish" }
      ]
    },
    {
      "key": "speaks-french",
      "label": "C1 French where courses are taught in French",
      "points": 5,
      "when": [
        { "type": "student", "criterion": "language.french", "atLeast": 5 },
        { "type": "destination", "tag": "teachingLanguage", "includes": "French" }
      ]
    },
    {
      "key": "speaks-portuguese",
      "label": "C1 Portuguese where courses are taught in Portuguese",
      "points": 5,
      "when": [
        { "type": "student", "criterion": "language.portuguese", "atLeast": 5 },
        { "type": "destination", "tag": "teachingLanguage", "includes": "Portuguese" }
      ]
    }
  ],
  "tieBreaks": ["gpa", "english"]
}
```

- **Scale:** maps the raw value to 0–100 in a straight line, cut at both ends. `zeroAt` above `hundredAt` means lower is better, as for absences.
- **Weight:** an integer from 0 to 100. Weights need not add up to 100; at least one must be positive. Weight 0 keeps a criterion available for thresholds, bonuses and ties.
- **Default:** the value used for a student who has none, so adding a criterion never breaks an existing cohort.
- **Threshold (optional):** the school-wide limit on the raw value. Where the destination also has a requirement, the stricter one applies: the higher for "higher is better", the lower for "lower is better". A value equal to the limit passes.
- **Bonus:** integer points from 1 to 100, added when every condition holds. Bonuses add up, and the total may exceed 100. **(call)**
- **Ties:** compared on raw values, in the listed order.
- **Undeclared requirement:** a destination requirement on a criterion missing from the configuration is an error, never silently ignored. **(call)**

### Adding a criterion

1. Add its entry to `criteria` in a new configuration version, with a default.
2. Provide the attribute for students who have a value.

No code changes. One test does exactly this with a "personal project" criterion.

### Validation

- **Shape** (types, ranges, unknown fields): a strict Zod schema in `apps/api/src/contracts/rule-configuration.ts`. It sits outside the adapters because both the import and the M4 routes need it, and one adapter may not import another. **(call)**
- **Meaning** (unique keys, known criteria in bonuses and ties, a positive weight, `zeroAt` different from `hundredAt`): the domain, which throws an `InvalidRuleConfigurationError` listing every problem with its field path. M4 maps these to field errors in the form.

## Scoring

For each student and each wished destination, the engine returns an evaluation:

```ts
type Evaluation = {
  studentId: string;
  destinationId: string;
  eligible: boolean;
  score: number; // integer thousandths of a point: 73125 means 73.125
  criteria: { key: string; value: number; defaulted: boolean; normalised: number; weight: number }[];
  bonuses: { key: string; points: number }[]; // only those granted
  failedThresholds: { key: string; value: number; limit: number; source: "configuration" | "destination" }[];
};
```

- `score` = weighted average of the normalised values, plus granted bonuses.
- Normalised values and scores are rounded to integer thousandths, so comparisons are exact and results do not depend on number formatting. **(call)**
- Ineligible students are still scored, so the explanation is complete, but they are never ranked.

Each destination then ranks its eligible applicants by score, then by the configured ties, then by a draw. The draw orders students by the SHA-256 of the cohort seed and the student id. It is one draw for all destinations, and it does not change for existing students when others are added. **(call)**

NFR-6 names the cohort seed as the only seed, so runs have no separate one. Ids are compared by code unit, never by locale.

## Algorithms

Both implement one interface: wishes, ranked applicants and seats in; one destination or none per student out.

- **Gale-Shapley (student-proposing):** each student applies to their best remaining wish; a destination holds its best-ranked applicants up to its seats and rejects the rest, who apply to their next wish.
- **Boston:** in round *k*, every unassigned student applies to their *k*-th wish; destinations admit by rank within the seats left, and admissions are final. An ineligible wish uses up its round. **(call)**

With *n* students, *w* wishes each and *d* destinations, ranking costs O(nw log n) and grows faster than both algorithms.

### Stability check

It runs after every assignment, whatever the algorithm. A student and a destination form a blocking pair when the student is eligible there, prefers it to what they obtained, and the destination has a free seat or admitted someone it ranks lower. Gale-Shapley must always give 0. The check is separate code that shares no logic with the algorithms.

### Metrics

Stored as counts, with rates derived from them:

- students assigned their first wish, over all students;
- unassigned students, over all students;
- mean rank obtained, over assigned students (none when nobody is assigned);
- blocking pairs.

### Reasons for missed wishes

For every wish ranked above the one obtained, or every wish when unassigned:

| Reason | When | Details |
|---|---|---|
| `threshold` | The student is not eligible | Each failed threshold with the value and the limit |
| `score` | Everyone admitted ranks above the student | The student's score and the last admitted student's score; when they are equal, the tie-break that decided |
| `earlier_round` | Boston only: the student ranks above someone admitted, but the seats were filled in an earlier round | Both scores and the round in which the last seat was filled |
| `same_round` | Boston only: the student ranks above someone admitted earlier, but lost the last seat to a better-ranked student in their own round | The round, the student's score, the score of the last student admitted in that round, and the tie-break when they are equal |
| `no_seats` | The destination offers no seats | None |

`earlier_round`, `same_round` and `no_seats` go beyond FR-20 as first written, but without them some explanations would be false. `same_round` was added on 2026-12-24, when a review found the case. No reason names another student. **(call)**

## Storage

Four tables, added with a Drizzle migration:

| Table | Content |
|---|---|
| `rule_configurations` | Id, name, creation date |
| `rule_configuration_versions` | Configuration id, version number (unique together), document, creation date |
| `assignment_inputs` | Content hash (primary key), cohort and destinations as used |
| `assignment_runs` | Configuration version, input hash, algorithm, engine version, assignments with reasons, metrics, result hash, duration, creation date |

- **Immutable:** a database trigger refuses updates and deletes on versions, inputs and runs. Changing a configuration creates the next version. Which run is official belongs to the campaign (M4), so publishing needs no update here.
- **Snapshot:** a run keeps the destinations and students it used, so later edits cannot change it. Runs on the same input share one snapshot, which suits "what if" comparisons and the free database plan. **(call)**
- **Breakdowns are not stored:** 5,000 per run would be the largest part, and they can be computed again from the snapshot. The reasons shown to students are stored. **(call)**
- **Engine version:** a constant raised whenever a code change alters results. A test compares the hash of a fixed cohort's result and fails if it changes. **(call)**

## Use cases

In `apps/api/src/application`, each depending only on ports:

| Use case | Does |
|---|---|
| `createRuleConfiguration` | Validates and stores version 1 |
| `addRuleConfigurationVersion` | Validates and stores the next version; two simultaneous saves cannot create the same number |
| `runAssignment` | Loads the version and cohort, scores, assigns, checks, stores the run with its duration |
| `replayRun` | Computes a stored run again from its snapshot and says whether the result hash matches |

- The cohort comes through a `CohortSource` port. M2 provides the database version; M3 tests use an in-memory one.
- The duration covers scoring, ranking, assignment and metrics, not database access. It is stored beside the result, never inside the hashed part.
- The hashed result is JSON with a fixed field order, students sorted by id.

## Tests

- **Rules engine:** scales in both directions, defaults, stricter threshold, limits met exactly, bonuses by destination, ties, invalid configurations, the added criterion.
- **Algorithms:** hand-checked cases, including one where Boston and Gale-Shapley differ; then hundreds of small seeded random cases compared with an exhaustive search: Gale-Shapley is stable and no stable assignment gives any student a better wish.
- **Stability checker:** hand-made unstable assignments, including a free seat.
- **Replay:** same input twice gives the same bytes, with students and destinations in any order.
- **Database** (CI's PostgreSQL): round trip, version numbering, trigger refusals, replay after a destination changes.
- **Performance:** 1,000 students and 100 destinations, each algorithm under 5 seconds in CI; the measured times are printed in the log.

Test cohorts come from a small seeded helper, not from the M2 generator: one balanced and one with oversubscribed destinations.

## Documentation

Delivered with the code: the configuration format and add-a-criterion guide (`docs/technical/rules-engine.md`), the algorithms with complexity, protocol and comparison (`docs/technical/algorithms.md`), the new tables in the field dictionary, and an ADR for destination-dependent ranking and run snapshots. The comparison is measured on test cohorts first, and again on the generated cohort once M2 delivers it.

## Constraints

- No new dependency. The domain uses only the standard library (`node:crypto` for SHA-256), and the layer rules stay enforced.
- Tests ship in the same change as the code, and `pnpm check` stays green.

## Left to the implementer

File layout inside `packages/domain`, internal types, and the test helper's distributions.
