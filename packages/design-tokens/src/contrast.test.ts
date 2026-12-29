import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast.ts";
import { type ColorName, colors, semanticColors } from "./tokens.ts";

// The published page is the list of pairs the interface may use: reading it keeps it true.
const page = readFileSync(
  new URL("../../../docs/identity/colour-and-type.md", import.meta.url),
  "utf8",
);
const publishedColors = [...page.matchAll(/^\| `([\w-]+)` \| `(#[0-9A-F]{6})` \|/gm)].map(
  ([, name = "", value = ""]) => ({ name, value }),
);
const publishedPairs = [
  ...page.matchAll(/^\| `([\w-]+)` \| `([\w-]+)` \| ([\d.]+):1 \| (Text|UI component) \|/gm),
].map(([, foreground = "", background = "", ratio = "", use = ""]) => ({
  foreground: foreground as ColorName,
  background: background as ColorName,
  ratio,
  use,
}));

describe("contrastRatio", () => {
  it("gives the WCAG reference values in any order", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 10);
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 10);
    expect(contrastRatio("#10233F", "#10233F")).toBe(1);
  });
});

describe("colour and typography page", () => {
  it("publishes exactly the colours of tokens.ts", () => {
    expect(Object.fromEntries(publishedColors.map((c) => [c.name, c.value]))).toEqual(colors);
  });

  it("has every contrast row read by this test", () => {
    const section = page.split("## Contrast")[1]?.split("## Typography")[0] ?? "";
    expect(publishedPairs.length).toBeGreaterThan(0);
    expect(publishedPairs).toHaveLength(section.match(/^\| `/gm)?.length ?? 0);
  });

  it.each(publishedPairs)("$foreground on $background ($use) passes AA at $ratio:1", (pair) => {
    const ratio = contrastRatio(colors[pair.foreground], colors[pair.background]);
    expect(ratio).toBeGreaterThanOrEqual(pair.use === "Text" ? 4.5 : 3);
    expect(ratio.toFixed(2)).toBe(pair.ratio);
  });
});

describe("semantic colours", () => {
  const resolved: Record<string, string> = { ...colors };
  for (const [name, source] of Object.entries(semanticColors)) resolved[name] = colors[source];
  const foregrounds = Object.keys(semanticColors).filter((name) => name.endsWith("-foreground"));

  it("never redefine a palette name", () => {
    expect(Object.keys(semanticColors).filter((name) => name in colors)).toEqual([]);
  });

  it.each(foregrounds)("%s is readable on its background", (name) => {
    const background = resolved[name.replace("-foreground", "")] ?? "";
    expect(contrastRatio(resolved[name] ?? "", background)).toBeGreaterThanOrEqual(4.5);
  });
});
