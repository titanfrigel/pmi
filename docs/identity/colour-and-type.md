# Colour and typography

The colours and fonts of Gale Institute, for the web app, the Android app and the documentation ([FR-1](../product/requirements.md), [NFR-7](../product/requirements.md)). The name, tone of voice and logo are on the [school identity](./index.md) page.

In the code, these values live in `packages/design-tokens/src/tokens.ts` ([ADR 0016](../adr/0016-design-tokens-and-styling.md), [ADR 0018](../adr/0018-token-names-that-follow-shadcn-ui.md)), which also holds the spacing unit (4 px) and the corner radii (8 px for buttons and inputs, 12 px for rows and tiles, 16 px for web cards). `pnpm tokens` regenerates the Tailwind theme both apps read. A test compares the palette and contrast tables below with the code and recomputes every ratio.

## Palette

![Gale Institute colour palette: brand, neutral, tint and state colours with their names and hex values](./palette.svg)

A navy and orange identity on a blue-grey background. Pages are never plain white: cards sit on `surface`, and each page opens on an `ink` band.

### Brand

| Name | Value | Use |
|---|---|---|
| `ink` | `#10233F` | Body text and headings on light backgrounds; dark bands and headers |
| `brand` | `#C2410C` | The one primary action of a view (white text), rank 1, the current step |
| `brand-strong` | `#9A3412` | Accent text and links on light and tinted backgrounds; hover state of the primary action |
| `brand-on-ink` | `#FB923C` | Primary action and selected state on `ink` (with `ink` text) |
| `highlight-on-ink` | `#FDBA74` | Eyebrows, links and focus rings on `ink`; hover state of the primary action on `ink` |

### Neutrals

| Name | Value | Use |
|---|---|---|
| `surface` | `#E9EEF5` | Page background |
| `surface-card` | `#FFFFFF` | Cards, inputs, bottom navigation |
| `surface-muted` | `#F1F5F9` | Rows and tiles inside a card |
| `border` | `#CBD5E1` | Decorative separators and card outlines, never for controls |
| `border-control` | `#64748B` | Input and select borders |
| `ink-muted` | `#475569` | Secondary text |
| `ink-subtle` | `#334155` | Small print on tinted backgrounds: map credits, notes |
| `on-ink` | `#FFFFFF` | Text and icons on `ink` |
| `on-ink-muted` | `#CBD5E1` | Secondary text and inactive navigation on `ink` |

### Tints

| Name | Value | Use |
|---|---|---|
| `brand-tint` | `#FFEDD5` | Explanations, the fictional-partnerships notice, highlighted tiles |
| `brand-tint-soft` | `#FFF7ED` | Selected rows and cards on light backgrounds |
| `notice-text` | `#7C2D12` | Text on `brand-tint` |

### States

| Name | Value | Use |
|---|---|---|
| `success` | `#166534` | Saved, synced, ready offline |
| `success-tint` | `#DCFCE7` | Background of success badges |
| `error` | `#B91C1C` | Field errors and destructive actions |
| `error-tint` | `#FEE2E2` | Background of error summaries |
| `warning` | `#78350F` | Warnings and sample-data labels |
| `warning-tint` | `#FEF3C7` | Background of warning badges |
| `focus` | `#C2410C` | Focus ring on light backgrounds: 3 px, 2 px offset |

## Colour never carries information alone

Every meaning shown by a colour is also shown by a word, an icon, a number or a shape:

- States always have a word or an icon: "Error: enter a date", a check mark next to "Saved".
- Wish ranks always show their number, not only the orange of rank 1.
- The better value in a comparison table carries a label, not only a colour.
- Links in text are underlined.
- The map always has an equivalent list view.

## Contrast

WCAG 2.2 AA asks for at least 4.5:1 for text, 3:1 for large text, and 3:1 for interface components and focus indicators. Every pair the interface uses meets the text threshold, even when the text is large. The ratios are computed from the values above with the WCAG relative luminance formula.

| Foreground | Background | Ratio | Use | Minimum | Result |
|---|---|---|---|---|---|
| `ink` | `surface-card` | 15.74:1 | Text | 4.5:1 | Pass |
| `ink` | `surface` | 13.50:1 | Text | 4.5:1 | Pass |
| `ink` | `surface-muted` | 14.37:1 | Text | 4.5:1 | Pass |
| `ink-muted` | `surface-card` | 7.58:1 | Text | 4.5:1 | Pass |
| `ink-muted` | `surface` | 6.50:1 | Text | 4.5:1 | Pass |
| `ink-muted` | `surface-muted` | 6.92:1 | Text | 4.5:1 | Pass |
| `ink-subtle` | `surface` | 8.88:1 | Text | 4.5:1 | Pass |
| `ink-subtle` | `brand-tint` | 9.04:1 | Text | 4.5:1 | Pass |
| `on-ink` | `ink` | 15.74:1 | Text | 4.5:1 | Pass |
| `on-ink-muted` | `ink` | 10.60:1 | Text | 4.5:1 | Pass |
| `highlight-on-ink` | `ink` | 9.33:1 | Text | 4.5:1 | Pass |
| `ink` | `brand-on-ink` | 6.95:1 | Text | 4.5:1 | Pass |
| `ink` | `highlight-on-ink` | 9.33:1 | Text | 4.5:1 | Pass |
| `on-ink` | `brand` | 5.18:1 | Text | 4.5:1 | Pass |
| `on-ink` | `brand-strong` | 7.31:1 | Text | 4.5:1 | Pass |
| `brand-strong` | `surface-card` | 7.31:1 | Text | 4.5:1 | Pass |
| `brand-strong` | `surface` | 6.27:1 | Text | 4.5:1 | Pass |
| `brand-strong` | `brand-tint-soft` | 6.88:1 | Text | 4.5:1 | Pass |
| `notice-text` | `brand-tint` | 8.18:1 | Text | 4.5:1 | Pass |
| `success` | `success-tint` | 6.49:1 | Text | 4.5:1 | Pass |
| `success` | `surface-card` | 7.13:1 | Text | 4.5:1 | Pass |
| `error` | `error-tint` | 5.30:1 | Text | 4.5:1 | Pass |
| `error` | `surface-card` | 6.47:1 | Text | 4.5:1 | Pass |
| `warning` | `warning-tint` | 8.15:1 | Text | 4.5:1 | Pass |
| `warning` | `surface-card` | 9.07:1 | Text | 4.5:1 | Pass |
| `border-control` | `surface-card` | 4.76:1 | UI component | 3:1 | Pass |
| `border-control` | `surface` | 4.08:1 | UI component | 3:1 | Pass |
| `focus` | `surface-card` | 5.18:1 | UI component | 3:1 | Pass |
| `focus` | `surface` | 4.44:1 | UI component | 3:1 | Pass |
| `highlight-on-ink` | `ink` | 9.33:1 | UI component | 3:1 | Pass |
| `brand` | `surface-card` | 5.18:1 | UI component | 3:1 | Pass |
| `brand-on-ink` | `ink` | 6.95:1 | UI component | 3:1 | Pass |

A pair not in this table is not used. Adding one means computing its ratio and adding it here.

## Typography

Two families, both under the [SIL Open Font License 1.1](https://openfontlicense.org/), free to use, embed and ship in the apps:

| Family | Use | Weights | Sources |
|---|---|---|---|
| Space Grotesk, by Florian Karsten | Display: titles, key figures, rank numbers, the logo wordmark | 500, 600, 700 | [Google Fonts](https://fonts.google.com/specimen/Space+Grotesk), [GitHub](https://github.com/floriankarsten/space-grotesk) |
| Inter, by Rasmus Andersson | Everything else: body text, buttons, inputs, labels | 400, 500, 600, 700 | [Google Fonts](https://fonts.google.com/specimen/Inter), [GitHub](https://github.com/rsms/inter) |

Fallback: `system-ui, sans-serif`.

### Scale

| Style | Family | Size / line height | Weight | Use |
|---|---|---|---|---|
| `display-xl` | Space Grotesk | 52 / 56 px, -1.5 px | 700 | One hero title per page (web) |
| `display-l` | Space Grotesk | 40 / 44 px, -1 px | 700 | Page titles (web); hero titles on Android at 30–32 |
| `heading-1` | Space Grotesk | 28 / 34 px, -0.5 px | 700 | Android screen titles, destination names |
| `heading-2` | Space Grotesk | 22 / 28 px | 700 | Card and section titles |
| `heading-3` | Space Grotesk | 18 / 24 px | 700 | Small card titles, list item titles |
| `numeral` | Space Grotesk | 26 / 30 px | 700 | Key figures in tiles and tables |
| `eyebrow` | Inter | 13 / 18 px, +1.5 px, uppercase | 700 | Label above a title |
| `body-l` | Inter | 18 / 27 px | 400 | Lead paragraph under a page title |
| `body` | Inter | 16 / 24 px | 400 | Default text, buttons, inputs |
| `body-s` | Inter | 14 / 21 px | 400 | Metadata, help text |
| `caption` | Inter | 12 / 16 px | 500 | Photo credits and the Android notice only |

### Rules

- Body text is at least 16 px on the web. Nothing is smaller than 12 px.
- On Android, sizes are set in sp so they follow the system text size.
- Layouts survive 200 % zoom and the largest Android text size without losing content.
