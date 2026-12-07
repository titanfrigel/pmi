---
status: accepted
date: 2026-12-07
packages: [vitepress]
---

# Documentation site

## Context and problem

The project needs complete user documentation for non-technical students and administrators (an illustrated step-by-step guide, FAQ, glossary, accessibility features) and technical documentation (FR-31, FR-32). Documentation is versioned in `/docs` as Markdown or published from it.

## Decision drivers

- Markdown source in the repository, reviewed in PRs.
- A readable, searchable site for non-technical readers that the platform can link to.
- Low setup cost; same tooling family as the web app.
- Free hosting.

## Considered options

| Option | Verdict |
|---|---|
| VitePress published on GitHub Pages | Chosen: Markdown, Vite-based like the web app, built-in local search |
| Docusaurus | Rejected: heavier React setup for the same result |
| Plain Markdown browsed on GitHub | Rejected: no tooling, but a poor experience for non-technical readers |

Package health on 2026-12-07: `vitepress` 1.6.4, last published 2026-10-25, ~2M weekly downloads; `@docusaurus/core` 3.10.2, ~2.1M.

## Decision outcome

Chosen: VitePress, building the Markdown in `/docs` into a site deployed to GitHub Pages by CI on merge to `main`.

## Consequences

- GitHub Pages is free on the public repository.
- The site builds in CI on every PR, so broken links fail the check.
- Exit path: the content is plain Markdown.

## Links

- [VitePress](https://vitepress.dev/)
- [GitHub Pages](https://docs.github.com/en/pages)
