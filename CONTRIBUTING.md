# Contributing

## Workflow

- Work on a feature branch named `<type>/<short-topic>`, where `<type>` is a Conventional Commit type (`feat`, `fix`, `docs`, `chore`, ...), for example `feat/wish-form`.
- Open pull requests into the integration branch: `dev`.
- Releases are pull requests from `dev` into `main`.
- Every pull request is linked to its issue on the GitHub Projects board and reviewed by another team member before merge.
- One purpose per pull request, with a description of what changed and why. The pull request title follows Conventional Commits; CI checks it.
- Docs are updated in the same pull request as the code: README, requirements, architecture overview and decision records where they are affected.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `feat(api): add wish endpoint` or `fix(domain): break ties by seed`. Keep commits small and single-purpose.

## Language

All code, comments, commit messages, documentation and pull requests are written in English.

## Checks

Run the `check` entry point before pushing; CI runs the same command:

```sh
pnpm check
```

This command is added with the repository tooling and is not available yet.

## Tests

Write tests in the same pull request as the feature they cover. The rules engine, both assignment algorithms (including the automatic stability check) and the generator's reproducibility must stay covered, and the mobile app has its own logic and UI tests. Coverage is reported in CI but not enforced.

## Hooks

A secret scanner (gitleaks) runs as a pre-commit hook and again in CI. The hook install command is added here with the repository tooling.

## Dependencies

A new direct dependency needs an accepted ADR (architecture decision record) in `docs/adr/` that lists it, in the same pull request. CI runs a dependency check and fails the pull request without one. Accepted ADRs are append-only: supersede them with a new ADR, never rewrite them. Use `docs/adr/README.md` for the index and the existing records as the format.

## Review checklist

- `check` passes and new behavior has tests as described above.
- Layer rules in `docs/architecture/overview.md` still hold.
- New user-facing UI meets WCAG 2.2 AA: keyboard reachable, labelled, sufficient contrast, no information by colour alone.
- Every new real data point has a source, and every photo has an author and a licence.
