---
status: accepted
date: 2026-12-07
packages: []
---

# Assignment algorithms

## Context and problem

At least two assignment algorithms are required, one of them a stable matching (Gale-Shapley), compared on first-wish rate, unassigned rate, mean rank and stability (FR-13, FR-14), within 5 seconds for 1,000 students (NFR-1). Students rank five destinations; destinations rank students by the rules-engine score (ADR 0011) and have limited seats.

## Decision drivers

- One stable algorithm, required by the subject.
- A second algorithm whose comparison with the first is informative.
- Deterministic results for replay (NFR-6).
- Simple enough to implement, test and explain.

## Considered options

| Option | Verdict |
|---|---|
| Student-proposing deferred acceptance (Gale-Shapley) | Chosen as the stable algorithm: student-optimal stable matching |
| Boston (immediate acceptance) | Chosen as the second algorithm: widely used in practice, favours first wishes but is not stable, which makes the comparison clear |
| Serial dictatorship by score | Rejected: simple, but closely mirrors deferred acceptance with a single global ranking |
| Optimisation-based assignment (for example min-cost flow) | Rejected: maximises satisfaction but costs more to build and explain |

## Decision outcome

Chosen: student-proposing deferred acceptance and Boston, both implemented in our own pure TypeScript domain code. A shared checker counts blocking pairs for any result. Ties are broken by the configuration's tie-break rules, then by a seeded deterministic order.

## Consequences

- Both algorithms are pure functions of cohort, configuration and seed, which makes replay and testing straightforward.
- The benchmark (timing for 1,000 students per algorithm) runs in CI and its results feed the algorithm comparison document.
- Further algorithms can be added behind the same interface.

## Links

- [Gale and Shapley, College Admissions and the Stability of Marriage (1962)](https://doi.org/10.2307/2312726)
- [Abdulkadiroğlu and Sönmez, School Choice: A Mechanism Design Approach (2003)](https://doi.org/10.1257/000282803321455188)
- [ADR 0011: Rules engine representation](0011-rules-engine-representation.md)
