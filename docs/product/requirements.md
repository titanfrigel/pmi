# Requirements

Source: the project subject for the Epitech PGE5 professional project, 2026–2027 (not redistributed in this repository).

## Problem

A fictional engineering school must assign its 1,000 fourth-year students to 100 real partner universities for an exchange semester. The assignment must respect students' ordered wishes and profiles, and the rules (weights, thresholds, bonuses, tie-breakers, new criteria) must be changeable by the administration without a developer. Results must be explainable to each student and reproducible from a versioned configuration.

The platform is an educational project: partnerships are fictional, all student data is generated, and the platform will not be used outside the project.

## Users

- **Student**: browses destinations on a map and a list, reads university pages, submits and edits five ordered wishes on the web or the mobile app, reads their result and why they got it.
- **Administrator**: configures assignment rules and criteria, runs and compares simulations, replays a past assignment, publishes results, reads statistics.
- **Contributor**: a developer outside the team who must run the platform and its tests within 15 minutes using only the README.
- **Assessor**: the jury reviewing the repository, documentation, accessibility evidence and the live demo.

## Goals

- G1. Assign 1,000 students to 100 destinations with configurable rules and at least two algorithms, one of them stable (Gale-Shapley).
- G2. Give students an accessible web and native mobile experience to explore destinations, submit wishes and understand their result.
- G3. Give administrators the means to tune rules without code changes and to compare configurations side by side.
- G4. Ship a repository a newcomer can run in 15 minutes, with CI/CD, tests and complete user and technical documentation.
- G5. Meet WCAG 2.2 AA (RGAA) on web and mobile, with an audit and an accessibility statement.
- G6. Use only original branding, sourced real data and freely licensed, credited photos.

## Non-goals

- No real students, real partnerships or production use.
- No reference to Epitech or any existing school (name, logo, colours, internal vocabulary).
- No university logos and no photos taken from search engines or university websites.
- No app store publication; a demo on a device or emulator is enough.
- Only one mobile platform (iOS or Android, chosen in an ADR).
- The mobile app covers the student area only; administration is web only.
- No wrapped web apps on mobile (PWA, Ionic/Capacitor, Cordova, WebView).

## Functional requirements

### School identity

- FR-1. The school has an original name, logo and visual identity (colours, typography, tone), delivered as a 1–2 page style guide whose colours meet the contrast requirements (G6, G5).
- FR-2. Every page of the platform shows the notice "Educational project: fictional partnerships" together with the original « Projet pédagogique : partenariats fictifs » (G6).

### Destination data

- FR-3. The catalogue holds 100 real universities, with at least one on each inhabited continent (Europe, Asia, Africa, North America, South America, Oceania) (G1, G6).
- FR-4. Each university record holds: identity (name, city, country, GPS coordinates); photos of campus and city with author, licence and alt text; a description (presentation, fields taught, teaching language, local life) written by the team; a sourced cost-of-living estimate (housing, food, transport, monthly total); fictional but consistent access conditions (seats, minimum GPA, minimum English level); fictional practical information (length of stay, period, fees) (G6).
- FR-5. Every real data point stores its source; every photo stores its author and licence (G6).
- FR-6. Fictional attributes stay consistent: more selective universities have fewer seats and higher thresholds (G1).

### Student generator

- FR-7. A generator produces 1,000 fictional students with realistic distributions of GPA, English score (TOEIC or IELTS), extracurricular score, level in each local language required by a destination, and five ordered wishes (G1).
- FR-8. Generation is reproducible: the same seed and parameters produce the same cohort (G1).
- FR-9. The generator supports stress scenarios, at least: oversubscribed destinations and a cohort weak in English (G1).

### Rules engine

- FR-10. Administrators configure criterion weights, elimination thresholds, bonuses and tie-break rules from the admin interface (G3).
- FR-11. Administrators add a new criterion (for example a personal project or absences) without a code change (G3).
- FR-12. Configurations are versioned and immutable once used; an assignment can be replayed from its configuration version, cohort and seed with an identical result (G1, G3).

### Assignment algorithms

- FR-13. At least two assignment algorithms are available: student-proposing deferred acceptance (Gale-Shapley) and a second one, Boston (immediate acceptance) unless its ADR decides otherwise (G1).
- FR-14. Each run reports: % of students assigned their first wish, % unassigned, mean rank obtained, and stability (number of blocking pairs, checked automatically) (G1, G3).
- FR-15. Each run records its computation time for 1,000 students (G1).

### Student area (web and mobile)

- FR-16. Students browse the catalogue on an interactive world map where each destination is a point that opens its page (G2).
- FR-17. Map and list are filterable by continent, country, teaching language, required English level and cost of living (G2).
- FR-18. An equivalent list view offers the same information and filters as the map (G2, G5).
- FR-19. Students submit, reorder and edit five ordered wishes while the campaign is in the wishes-open phase (G2).
- FR-20. Students see their published result with, for each higher-ranked wish, the reason it was not obtained: the elimination threshold not met, their score compared with the last admitted student's score, the seats filled in an earlier round, or no seats offered (G2).
- FR-21. Wishes stay in sync between web and mobile through the same API (G2).

### Administration area (web only)

- FR-22. Administrators run simulations with a chosen configuration, algorithm and cohort (G3).
- FR-23. A "what if" view compares two configurations side by side on the FR-14 metrics (G3).
- FR-24. Administrators view statistics dashboards on demand, assignments and outcomes (G3).
- FR-25. Administrators publish one run as the official result, which triggers the result notification (G2, G3).
- FR-25a. A campaign moves through phases set by the administrator, with dates: wishes open → wishes closed → simulations → published. Wishes are locked outside the wishes-open phase (G2, G3).

### Mobile app

- FR-26. The mobile app is native or built with a cross-platform framework using mobile components, on one platform (G2).
- FR-27. The catalogue is available offline (G2).
- FR-28. The app notifies the student when results are published (G2).

### Accounts and access

- FR-29. Student and administrator accounts are separate; permissions are checked server-side; a student can neither read nor change another student's data (G1).
- FR-30. The demo dataset (destinations, generated students, demo student and admin accounts, sample configurations) loads automatically on first start (G4).

### Documentation

- FR-31. User documentation for students and administrators: illustrated step-by-step guide, FAQ, glossary (GPA, wish, stability…), accessibility features (G4).
- FR-32. Technical documentation: architecture, ADRs, data model and field dictionary, rules-engine format with a commented example and the add-a-criterion procedure, algorithms with complexity and benchmark results, API reference (OpenAPI), data collection method and photo licences, generator parameters, mobile architecture and offline handling, operations (configuration, CI/CD, deployment, accessibility audit) (G4).
- FR-33. The README declares which AI tools were used and for what (G4).

## Non-functional requirements

- NFR-1. Performance: each algorithm assigns 1,000 students to 100 destinations in under 5 seconds on the CI runner; the measured time is published in the algorithm comparison.
- NFR-2. Performance: catalogue and map pages are interactive within 3 seconds on a mid-range mobile device over a 4G connection.
- NFR-3. Security: passwords are hashed with a modern adaptive algorithm; sessions are secure (HTTP-only, secure, same-site cookies or short-lived tokens); the OWASP Top 10 is addressed, in particular broken access control and injection.
- NFR-4. Security: generated data is handled as if it were real personal data; no secret is committed to the repository or its history; CI secrets live in GitHub secrets.
- NFR-5. Availability: the web platform is deployed automatically on every merge to `main` on a free hosting tier; best effort, no uptime target.
- NFR-6. Reproducibility: the same configuration version, cohort seed and algorithm produce byte-identical assignments.
- NFR-7. Accessibility: WCAG 2.2 AA on web and mobile: full keyboard use with visible focus and reachable map points; semantic HTML and labelled fields; 4.5:1 text contrast and no information carried by colour alone; meaningful alt text; explicit, field-linked form errors with a fix suggestion; 200% zoom and mobile without loss; `prefers-reduced-motion` respected; VoiceOver or TalkBack support, dynamic text sizes, touch targets of at least 44 pt / 48 dp.
- NFR-8. Onboarding: one command starts the full stack with demo data; one command runs all tests; a newcomer succeeds within 15 minutes using only the README.
- NFR-9. Quality: CI on every PR runs lint, web and mobile tests and builds; failing PRs cannot merge; each merge produces an installable mobile build as a pipeline artifact.
- NFR-10. Testing: tests cover at least the rules engine, the algorithms with an automatic stability check, generator reproducibility, and mobile logic and UI.
- NFR-11. Compliance: every real data point is sourced; photos are freely licensed and credited; AI-produced data is verified against a real source.

## Constraints

- Team of 3; delivery and defence at the end of January 2027; optional follow-up in December 2026.
- No budget: free tiers only for hosting and services.
- Stack is free but must be justified in the technical documentation.
- GitHub repository with a GitHub Projects board, issues with owner, label and status, milestones or iterations, PRs linked to issues and reviewed before merge, protected main branch.
- Mandatory files: README, CONTRIBUTING, LICENSE, CHANGELOG, CODE_OF_CONDUCT, issue and PR templates, documented `.env.example`, `.gitignore`.
- Semantic version tags at key milestones; locked dependencies.
- One language throughout: English for the UI, user documentation and technical documentation; versioned in `/docs` (Markdown) or published from it.

## Success metrics

| Metric | Baseline | Target |
|---|---|---|
| Newcomer time to running platform and tests | none | under 15 minutes |
| Assignment time, 1,000 students, per algorithm | none | under 5 seconds |
| Blocking pairs in the Gale-Shapley result | none | 0 |
| Automated accessibility audit (axe, Lighthouse) on key pages | none | no serious or critical violations; Lighthouse accessibility score of 95 or higher |
| Manual keyboard and screen-reader journeys, web and mobile | none | all student and admin journeys completed |
| Universities with a source for every real field and a licence for every photo | 0 | 100 |
| Replay of a published assignment | none | identical result |

## Open questions

None.
