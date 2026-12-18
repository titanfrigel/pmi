# School identity

Gale Institute is the fictional engineering school behind the international mobility platform. This page records its name, its story, its tone of voice and its logo ([FR-1](../product/requirements.md)). Colours and typography have [their own page](./colour-and-type.md), and the whole identity is summed up in the [style guide](./style-guide.md).

It is an educational project: every partnership is fictional, and nothing here refers to an existing school.

## Name

**Gale Institute**, in English, on the web app, the Android app and the documentation. The platform carries the school's name: there is no separate product name.

The name nods to the Gale-Shapley stable matching algorithm, which assigns students to universities on the platform. A gale is also the wind that carries you abroad.

The team validated the name on 10 December 2026. A web search that day found no school or university named Gale Institute. The name borrows no word, colour or symbol from an existing school.

## Story

The logo draws a matching: three students on the left, three universities on the right, each joined to one partner, and no pair that would rather swap. Every line is a pair that holds. At school, the platform pairs each student with the university that fits them; after school, the same idea pairs the graduate with a job.

Tagline: **Find your place.**

The promise that everyone finds their place is an ambition, never a guarantee. The algorithm can leave a student unassigned, and the interface says so plainly.

## Tone of voice

Clear, warm and straight. We talk to students as adults who make an important choice, and to administrators as colleagues.

- Second person, active voice, short sentences: "Your wishes are saved.", not "Wishes have been successfully recorded."
- Always say why. A result comes with its reason, a rule with its effect: "The last student admitted scored 74.2; your score was 71.6."
- Give the next step and its date: "Confirm your place by 30 March."
- Be honest about limits and about fiction: sample values are labelled, and fictional data is never presented as real.
- No jargon in the student area: say "how places are given", not "deferred acceptance". The admin area may name the algorithms.
- No emoji and no exclamation marks in interface text.

| Do | Don't |
|---|---|
| Wishes close on 15 March at 18:00. | Don't miss the deadline!!! |
| You met every threshold: only the score made the difference. | Unfortunately you were not selected. |
| Put first the place you want most. | Optimise your wish strategy. |
| Something wrong? Tell the international office. | Error 422: invalid profile. |

## Logo

![Gale Institute logo, full and compact versions: three points on the left joined by lines to three orange points on the right, beside the words Gale Institute. Navy on a white plate, white and light orange on a navy plate.](./logo-specimen.svg)

The logo has two parts: the **mark**, the six points and their three lines, and the **wordmark**, "Gale" with "INSTITUTE" below it. The wordmark is drawn in Space Grotesk and converted to outlines, so the files display the same everywhere, without the font installed.

| File | Use |
|---|---|
| [`gale-logo-full.svg`](./logos/gale-logo-full.svg) | Full logo on light backgrounds: headers, documents, the style guide |
| [`gale-logo-full-reverse.svg`](./logos/gale-logo-full-reverse.svg) | Full logo on the navy `ink` background (white and light orange) |
| [`gale-mark.svg`](./logos/gale-mark.svg) | Compact version on light backgrounds: small spaces, favicon |
| [`gale-mark-reverse.svg`](./logos/gale-mark-reverse.svg) | Compact version on the navy `ink` background |
| [`gale-app-icon.svg`](./logos/gale-app-icon.svg) | Android app icon: reverse mark on a rounded navy square |

![Gale Institute app icon: the white and orange mark on a rounded navy square](./logos/gale-app-icon.svg)

### Accessible name

Every file is an `img` role with the title "Gale Institute", its accessible name. When a logo is placed as an image, its alternative text is "Gale Institute". When it sits next to the visible name, such as in a header link, it is decorative: empty alternative text, so screen readers do not repeat the name.

### Rules

- Navy version on light backgrounds, reverse version on navy. No other colours, no gradients or shadows.
- Minimum size: 16 px for the mark, 120 px wide for the full logo.
- Clear space: half the mark's height on every side.
- Do not stretch, rotate or redraw the logo, and do not change the order of its points.
- The mark may grow into a background motif on navy bands. Its white points and lines then stay at low opacity, its orange points at full strength, and both columns of points stay visible.
