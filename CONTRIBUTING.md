# Contributing

## Set up

Follow the [README quick start](README.md#quick-start). `pnpm install` also installs the Git hooks (lefthook). If the first pnpm command fails with "resolve the installed pnpm", run it again: pnpm was still downloading its pinned version.

### Android builds on Windows

If `pnpm --filter @pmi/mobile android` fails in `expo-modules-core:buildCMakeDebug` with `ninja: error: manifest 'build.ninja' still dirty`, the native build hit the Windows 260-character path limit: enable long paths and use CMake 3.30 or later from the Android SDK manager, as described in [Expo's Windows long paths guide](https://docs.expo.dev/troubleshooting/windows-long-paths/), or clone the repository into a short folder such as `C:devpmi`.

## Workflow

- When you start working on an issue, move it to "In progress" on the GitHub Projects board if it is not there already.
- When its pull request is merged into `dev`, move the issue to "Done" on the board, and leave the issue open: it closes when the release reaches `main`.
- Work on a feature branch named `<type>/<short-topic>`, where `<type>` is a Conventional Commit type (`feat`, `fix`, `docs`, `chore`, ...), for example `feat/wish-form`.
- Branch from `dev` and open pull requests into `dev`, the integration branch. `main` only receives releases.
- Releases are pull requests from `dev` into `main`.
- Every pull request is linked to its issue on the GitHub Projects board and reviewed by another team member before merge.
- One purpose per pull request, with a description of what changed and why. The pull request title follows Conventional Commits; CI checks it.
- Docs are updated in the same pull request as the code: README, requirements, architecture overview and decision records where they are affected.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, for example `feat(api): add wish endpoint` or `fix(domain): break ties by seed`. Keep commits small and single-purpose.

End the commit message with a `Closes #<issue>` footer when the commit finishes an issue. Pull requests are squash-merged with their commit messages, so the footer reaches `main` with the release and GitHub closes the issue then. A `Closes` line only in the pull request description is lost in the squash.

## Language

All code, comments, commit messages, documentation and pull requests are written in English.

## Checks

Run the `check` entry point before pushing; CI runs the same command:

```sh
pnpm check
```

It runs Biome, markdownlint, the type check, Knip, dependency-cruiser, the OpenAPI and design token drift checks and every workspace's tests. Integration tests against PostgreSQL run when `DATABASE_URL` is set, as in CI.

## Design tokens

Colours, fonts, type scale, spacing and radii live in `packages/design-tokens/src/tokens.ts`. After changing it, run `pnpm tokens` and commit the regenerated `theme.css`. A colour change also updates the palette and contrast tables in `docs/identity/colour-and-type.md`: a test compares them with the tokens.

## Tests

Write tests in the same pull request as the feature they cover. The rules engine, both assignment algorithms (including the automatic stability check) and the generator's reproducibility must stay covered, and the mobile app has its own logic and UI tests. Coverage is reported in CI but not enforced.

## Hooks

lefthook installs the hooks on `pnpm install` (`pnpm exec lefthook install` reinstalls them). Before each commit, gitleaks scans the staged changes and Biome formats and lints the staged files. Never skip the hooks; CI runs gitleaks and `pnpm check` again.

## Versioning and releases

The project follows [Semantic Versioning](https://semver.org/). release-please reads the Conventional Commits merged into `main`, opens a release pull request with the next version and the `CHANGELOG.md` entry, and tags the release when it merges. Releases go `dev` → `main` through a pull request using the release template.

## Dependencies

A new direct dependency needs an accepted ADR (architecture decision record) in `docs/adr/` that lists it, in the same pull request. CI runs a dependency check and fails the pull request without one. Accepted ADRs are append-only: supersede them with a new ADR, never rewrite them. Use `docs/adr/README.md` for the index and the existing records as the format.

## Review checklist

- `check` passes and new behavior has tests as described above.
- Layer rules in `docs/architecture/overview.md` still hold.
- New user-facing UI meets WCAG 2.2 AA: keyboard reachable, labelled, sufficient contrast, no information by colour alone.
- Every new real data point has a source, and every photo has an author and a licence.
