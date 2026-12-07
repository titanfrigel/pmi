---
status: accepted
date: 2026-12-07
packages: []
---

# Rules engine representation

## Context and problem

Administrators set criterion weights, elimination thresholds, bonuses and tie-break rules (FR-10), add new criteria without code changes (FR-11), and configurations are versioned and replayable (FR-12). Students get an explanation per higher-ranked wish (FR-20), which needs a trace of how each score and threshold was computed.

## Decision drivers

- Covers weights, thresholds, bonuses and tie-breaks, configurable from a form-based admin UI.
- New criteria without code changes.
- Per-criterion trace for explanations.
- Deterministic, serialisable and versionable.
- Explainable at the defence.

## Considered options

| Option | Verdict |
|---|---|
| Own declarative configuration validated by Zod: criteria as data (attribute key, normalisation), weights, thresholds, conditional bonuses, tie-break order | Chosen: fits the narrow domain exactly and produces the trace explanations need |
| `json-logic-js` | Rejected: generic rules with no trace; last published 2024-07-09 |
| `json-rules-engine` | Rejected: event-driven rules, poor fit for a weighted score; last published 2025-02-20 |
| `filtrex` string expressions | Rejected: administrators would write expressions, a usability and accessibility risk |

## Decision outcome

Chosen: our own declarative rules configuration. Student attributes are stored as JSONB keyed by criterion; a criterion definition names an attribute key and its normalisation, so a new criterion is a data change. A configuration is a Zod-validated JSON document stored immutably with a version; evaluating it returns the score and a per-criterion trace.

## Consequences

- We own the evaluator: it is pure, deterministic and covered by unit tests.
- The configuration format is documented with a commented example and an add-a-criterion procedure (FR-32).
- If richer conditions become necessary, the bonus condition model can be extended without changing the overall format.

## Links

- [json-logic-js](https://github.com/jwadhams/json-logic-js), [json-rules-engine](https://github.com/CacheControl/json-rules-engine), [filtrex](https://github.com/joewalnes/filtrex)
- [ADR 0004: Database and data access](0004-database-and-orm.md)
