import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { destinationSchema } from "./destination.ts";

const file: unknown = JSON.parse(
  readFileSync(new URL("../../../../data/destinations.json", import.meta.url), "utf8"),
);

/** The tier table of `data/README.md`. */
const tiers = new Map([
  [5, { seats: [3, 6], gpa: [3.4, 3.7], ielts: 7 }],
  [4, { seats: [5, 9], gpa: [3, 3.3], ielts: 6.5 }],
  [3, { seats: [8, 13], gpa: [2.7, 2.9], ielts: 6 }],
  [2, { seats: [10, 16], gpa: [2.4, 2.6], ielts: 5.5 }],
  [1, { seats: [13, 22], gpa: [2, 2.3], ielts: 5 }],
] as const);

const toeicByIelts = new Map([
  [5, 550],
  [5.5, 650],
  [6, 750],
  [6.5, 820],
  [7, 880],
]);

describe("data/destinations.json", () => {
  const destinations = z.array(destinationSchema).parse(file);

  it("holds 100 destinations with unique ids, slugs and Wikidata items", () => {
    expect(destinations).toHaveLength(100);
    for (const key of ["id", "slug", "wikidataId"] as const) {
      expect(new Set(destinations.map((destination) => destination[key])).size).toBe(100);
    }
  });

  it("covers the six inhabited continents", () => {
    expect(new Set(destinations.map(({ location }) => location.continent)).size).toBe(6);
  });

  it("offers more seats than the 1,000 students", () => {
    const seats = destinations.reduce((sum, { fictional }) => sum + fictional.seats, 0);
    expect(seats).toBe(1107);
  });

  it.each(destinations)("$slug is consistent with its tier", (destination) => {
    const { costOfLiving, fictional, teachingLanguages } = destination;
    const { english, gpa, localLanguage } = fictional.requirements;
    const tier = tiers.get(fictional.selectivityTier as 1 | 2 | 3 | 4 | 5);
    if (!tier) throw new Error(`Unknown tier ${fictional.selectivityTier}`);

    expect(fictional.seats).toBeGreaterThanOrEqual(tier.seats[0]);
    expect(fictional.seats).toBeLessThanOrEqual(tier.seats[1]);
    expect(gpa).toBeGreaterThanOrEqual(tier.gpa[0]);
    expect(gpa).toBeLessThanOrEqual(tier.gpa[1]);

    const taughtInEnglish = teachingLanguages.includes("English");
    expect(english.ielts).toBe(taughtInEnglish ? tier.ielts : Math.max(5, tier.ielts - 0.5));
    expect(english.toeic).toBe(toeicByIelts.get(english.ielts));

    if (!taughtInEnglish) expect(localLanguage).not.toBeNull();
    if (localLanguage) {
      expect(teachingLanguages).toContain(localLanguage.language);
      expect(localLanguage.level).toBe(localLanguage.language === "Catalan" ? "B1" : "B2");
    }

    expect(costOfLiving.monthlyTotalEur).toBe(
      costOfLiving.housingEur + costOfLiving.foodEur + costOfLiving.transportEur,
    );
  });
});

describe("destinationSchema", () => {
  const [valid] = z.array(destinationSchema).parse(file);
  if (!valid) throw new Error("The dataset is empty");
  const { campus } = valid.photos;

  it.each([
    [
      "an unknown licence",
      { photos: { ...valid.photos, campus: { ...campus, license: "CC BY-NC 4.0" } } },
      "photos.campus.license",
    ],
    [
      "a missing licence URL",
      { photos: { ...valid.photos, campus: { ...campus, licenseUrl: null } } },
      "photos.campus.licenseUrl",
    ],
    [
      "a latitude out of range",
      { location: { ...valid.location, latitude: 91 } },
      "location.latitude",
    ],
    [
      "a record without description source",
      { sources: { ...valid.sources, description: [] } },
      "sources.description",
    ],
    ["an unknown field", { rating: 5 }, ""],
  ])("rejects %s", (_case, change, path) => {
    const result = destinationSchema.safeParse({ ...valid, ...change });
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([path]);
  });
});
