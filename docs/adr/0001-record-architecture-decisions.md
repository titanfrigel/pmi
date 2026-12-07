---
status: accepted
date: 2026-12-07
packages: []
---

# Record architecture decisions

## Context and problem

The project needs a justified stack and an architecture decision log as technical documentation deliverables. A team of three will make many structural choices (stack, data store, hosting, algorithms) that a future maintainer must be able to understand without asking the authors.

## Decision drivers

- The subject requires an ADR log with context, options, choice and consequences.
- Decisions must be reviewable in pull requests, next to the code.
- Dependencies must be approved explicitly before they are installed.

## Considered options

| Option | Verdict |
|---|---|
| Markdown ADRs in `docs/adr/`, MADR-style sections with `status`, `date`, `packages` frontmatter | Chosen: versioned with the code, reviewable in PRs, machine-readable approved package list |
| Wiki or external document | Rejected: not versioned with the code, not reviewed in PRs |
| No formal log, rationale in PR descriptions | Rejected: scattered and hard to find; does not meet the subject |

## Decision outcome

Chosen: Markdown ADRs in `docs/adr/NNNN-kebab-title.md`, because they live with the code and go through the same review. Each ADR has the sections Context and problem, Decision drivers, Considered options, Decision outcome, Consequences and Links, and frontmatter `status` (proposed, accepted, superseded, rejected), `date` and `packages` (the exact registry names the decision approves). ADRs are append-only: an accepted ADR is changed only by superseding it. `docs/adr/README.md` is a generated index.

## Consequences

- Every new dependency, service, data store or hosting provider needs an accepted ADR first.
- Slight overhead per decision, offset by a clear record for maintainers and the jury.
- The index must be regenerated whenever an ADR is added or its status changes.

## Links

- [MADR](https://adr.github.io/madr/)
- [Requirements](../product/requirements.md)
