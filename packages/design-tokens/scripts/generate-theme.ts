// Writes the Tailwind 4 theme from src/tokens.ts, to theme.css or to the path given as argument.
import { writeFileSync } from "node:fs";
import {
  colors,
  focusRing,
  fontFallback,
  fonts,
  radii,
  semanticColors,
  spacingUnit,
  type TextStyle,
  typeScale,
} from "../src/tokens.ts";

// rem, so that text and spaces follow the reader's text size.
const rem = (px: number) => `${px / 16}rem`;

function textStyle([name, style]: [string, TextStyle]): string[] {
  const lines = [
    `--text-${name}: ${rem(style.size)};`,
    `--text-${name}--line-height: ${rem(style.lineHeight)};`,
  ];
  if (style.letterSpacing !== undefined) {
    lines.push(`--text-${name}--letter-spacing: ${rem(style.letterSpacing)};`);
  }
  lines.push(`--text-${name}--font-weight: ${style.weight};`);
  return lines;
}

const sections = [
  Object.entries(colors).map(([name, value]) => `--color-${name}: ${value.toLowerCase()};`),
  Object.entries(semanticColors).map(
    ([name, source]) => `--color-${name}: var(--color-${source});`,
  ),
  Object.entries(fonts).map(
    ([name, { family }]) => `--font-${name}: "${family}", ${fontFallback};`,
  ),
  Object.entries(typeScale).flatMap(textStyle),
  [`--spacing: ${rem(spacingUnit)};`],
  Object.entries(radii).map(([name, value]) => `--radius-${name}: ${value}px;`),
  [`--focus-ring-width: ${focusRing.width}px;`, `--focus-ring-offset: ${focusRing.offset}px;`],
];

const body = sections.map((lines) => lines.map((line) => `  ${line}\n`).join("")).join("\n");
const theme = `/* Generated from src/tokens.ts by "pnpm tokens", do not edit. */\n@theme {\n${body}}\n`;

writeFileSync(process.argv[2] ?? new URL("../theme.css", import.meta.url), theme);
