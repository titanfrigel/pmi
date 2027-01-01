// Source of truth for the school identity (ADR 0016, ADR 0018). Usage of each value: docs/identity/colour-and-type.md.
// After a change, run `pnpm tokens` to regenerate theme.css.

export const colors = {
  // Brand
  ink: "#10233F",
  brand: "#C2410C",
  "brand-strong": "#9A3412",
  "brand-on-ink": "#FB923C",
  "highlight-on-ink": "#FDBA74",
  // Neutrals
  surface: "#E9EEF5",
  "surface-card": "#FFFFFF",
  "surface-muted": "#F1F5F9",
  border: "#CBD5E1",
  "border-control": "#64748B",
  "ink-muted": "#475569",
  "ink-subtle": "#334155",
  "on-ink": "#FFFFFF",
  "on-ink-muted": "#CBD5E1",
  // Tints
  "brand-tint": "#FFEDD5",
  "brand-tint-soft": "#FFF7ED",
  "notice-text": "#7C2D12",
  // States
  success: "#166534",
  "success-tint": "#DCFCE7",
  error: "#B91C1C",
  "error-tint": "#FEE2E2",
  warning: "#78350F",
  "warning-tint": "#FEF3C7",
  focus: "#C2410C",
} as const;

export type ColorName = keyof typeof colors;

/**
 * Names shadcn/ui and React Native Reusables components expect, mapped onto the palette.
 * `accent` is their discreet hover background. `border` is missing because the palette already
 * uses that name with the same meaning. `primary-strong` is our addition: the hover state of
 * `primary`, and the colour of links.
 */
export const semanticColors = {
  background: "surface",
  foreground: "ink",
  card: "surface-card",
  "card-foreground": "ink",
  popover: "surface-card",
  "popover-foreground": "ink",
  primary: "brand",
  "primary-foreground": "on-ink",
  "primary-strong": "brand-strong",
  secondary: "surface-muted",
  "secondary-foreground": "ink",
  muted: "surface-muted",
  "muted-foreground": "ink-muted",
  accent: "surface-muted",
  "accent-foreground": "ink",
  destructive: "error",
  input: "border-control",
  ring: "focus",
} as const satisfies Record<string, ColorName>;

export const fonts = {
  display: { family: "Space Grotesk", weights: [500, 600, 700] },
  sans: { family: "Inter", weights: [400, 500, 600, 700] },
} as const;

export const fontFallback = "system-ui, sans-serif";

export interface TextStyle {
  font: keyof typeof fonts;
  /** Pixels on the web, sp on Android. */
  size: number;
  lineHeight: number;
  letterSpacing?: number;
  weight: number;
  uppercase?: boolean;
}

export const typeScale = {
  "display-xl": { font: "display", size: 52, lineHeight: 56, letterSpacing: -1.5, weight: 700 },
  "display-l": { font: "display", size: 40, lineHeight: 44, letterSpacing: -1, weight: 700 },
  "heading-1": { font: "display", size: 28, lineHeight: 34, letterSpacing: -0.5, weight: 700 },
  "heading-2": { font: "display", size: 22, lineHeight: 28, weight: 700 },
  "heading-3": { font: "display", size: 18, lineHeight: 24, weight: 700 },
  numeral: { font: "display", size: 26, lineHeight: 30, weight: 700 },
  eyebrow: {
    font: "sans",
    size: 13,
    lineHeight: 18,
    letterSpacing: 1.5,
    weight: 700,
    uppercase: true,
  },
  "body-l": { font: "sans", size: 18, lineHeight: 27, weight: 400 },
  body: { font: "sans", size: 16, lineHeight: 24, weight: 400 },
  "body-s": { font: "sans", size: 14, lineHeight: 21, weight: 400 },
  caption: { font: "sans", size: 12, lineHeight: 16, weight: 500 },
} as const satisfies Record<string, TextStyle>;

/** Every space is a multiple of this unit, in pixels: `p-4` is 16 px. */
export const spacingUnit = 4;

/** Corner radii in pixels, under the names shadcn/ui components use for the same shapes. */
export const radii = {
  /** Buttons, inputs, rank badges. */
  md: 8,
  /** Rows, tiles, mobile cards. */
  lg: 12,
  /** Web cards, hero cards. */
  xl: 16,
} as const;

/** Focus ring in pixels. Its colour is `focus` on light backgrounds, `highlight-on-ink` on `ink`. */
export const focusRing = { width: 3, offset: 2 } as const;
