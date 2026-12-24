---
status: accepted
date: 2026-12-23
packages: []
---

# Destination-dependent ranking and run snapshots

## Context and problem

[ADR 0011](0011-rules-engine-representation.md) chose our own configuration format and [ADR 0012](0012-assignment-algorithms.md) chose Gale-Shapley and Boston. Two questions stayed open. First, how destinations rank students: if every destination uses the same ranking, Gale-Shapley gives the same result as serving students in score order. Second, how a stored run stays reproducible (NFR-6) when destinations, students or the code change later.

## Decision drivers

- The comparison of the two algorithms must say something (FR-13, FR-14).
- The administration must be able to maintain and explain the rules (FR-10, FR-15).
- The minimum levels in the destination dataset must be used, including local languages.
- An old run must replay exactly (NFR-6).
- The database is on a free plan with limited storage.

## Considered options

| Question | Option | Assessment |
|---|---|---|
| Ranking | Shared weights, plus bonuses that can depend on the destination | Chosen: rankings differ between destinations, with one set of weights |
| Ranking | One global score | Every destination has the same ranking, so Gale-Shapley is serial by score |
| Ranking | Weights per destination | 100 sets of weights to maintain and explain |
| Thresholds | Destination requirements and configuration minimums, the stricter applies | Chosen |
| Thresholds | Configuration only | Ignores the dataset's minimum levels |
| Thresholds | Destinations only | Does not meet FR-10 |
| Reproducibility | Snapshot of the input used by each run, shared between runs on the same input | Chosen |
| Reproducibility | References to the current students and destinations | A later edit changes or breaks the replay |

## Decision outcome

Chosen:

- One configuration holds shared weights. A bonus may depend on a destination tag, such as the teaching language. Thresholds combine the configuration's and the destination's limits, and the stricter applies.
- A run refers to an immutable configuration version and to an immutable snapshot of its cohort and destinations, stored once per content hash. It also records the engine version, a constant raised whenever a code change alters results, and the hash of its result.

## Consequences

- Good: the ranking of the same two students can differ between destinations, and each difference has a named reason.
- Good: replaying a run needs nothing but its own records, and a changed result is detected by its hash.
- Bad: rankings differ only where bonuses apply. With few bonuses, the two algorithms compare almost serial rankings.
- Bad: each distinct input is stored in full, about 1,000 students with their wishes.
- Neutral: a run made by an older engine version can differ on replay; the recorded version explains why.

## Links

- [ADR 0011: Rules engine representation](0011-rules-engine-representation.md)
- [ADR 0012: Assignment algorithms](0012-assignment-algorithms.md)
- [Rules engine documentation](../technical/rules-engine.md)
