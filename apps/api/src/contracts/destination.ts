import { z } from "zod";

const webUrl = z.url({ protocol: /^https?$/ });
const text = z.string().trim().min(1);
const euros = z.number().int().nonnegative();

/** Licences found in the dataset, as named by Wikimedia Commons; all allow reuse. */
const photoLicenses = [
  "CC0",
  "CC BY 2.0",
  "CC BY 2.5",
  "CC BY 3.0",
  "CC BY 4.0",
  "CC BY-SA 2.0",
  "CC BY-SA 2.0 uk",
  "CC BY-SA 2.5",
  "CC BY-SA 3.0",
  "CC BY-SA 3.0 de",
  "CC BY-SA 4.0",
  "FAL",
  "KOGL Type 1",
  "Attribution",
  "Copyrighted free use",
  "Public domain",
] as const;

/** Licences without a reference text to link to. */
const licensesWithoutUrl: readonly string[] = [
  "Attribution",
  "Copyrighted free use",
  "Public domain",
];

const photoSchema = z
  .strictObject({
    url: webUrl,
    page: webUrl,
    author: text,
    license: z.enum(photoLicenses),
    licenseUrl: webUrl.nullable(),
    alt: text,
  })
  .refine((photo) => photo.licenseUrl !== null || licensesWithoutUrl.includes(photo.license), {
    path: ["licenseUrl"],
    error: "This licence needs its URL",
  });

/** One record of `data/destinations.json`; the fields are described in `data/README.md`. */
export const destinationSchema = z.strictObject({
  id: z.number().int().positive(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: text,
  wikidataId: z.string().regex(/^Q\d+$/),
  website: webUrl,
  location: z.strictObject({
    city: text,
    country: text,
    countryCode: z.string().regex(/^[A-Z]{3}$/),
    continent: z.enum(["Africa", "Asia", "Europe", "North America", "Oceania", "South America"]),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  description: text,
  fieldsTaught: z.array(text).min(1),
  teachingLanguages: z.array(text).min(1),
  localLife: text,
  costOfLiving: z.strictObject({
    housingEur: euros,
    foodEur: euros,
    transportEur: euros,
    monthlyTotalEur: euros,
    cityBand: z.enum(["large", "regional"]),
  }),
  photos: z.strictObject({ campus: photoSchema, city: photoSchema }),
  sources: z.strictObject({
    identity: webUrl,
    coordinates: webUrl,
    description: z.array(webUrl).min(1),
    costOfLiving: z.array(webUrl).min(1),
  }),
  /** Invented for the project; everything outside this object is real and sourced. */
  fictional: z.strictObject({
    selectivityTier: z.number().int().min(1).max(5),
    seats: z.number().int().positive(),
    requirements: z.strictObject({
      gpa: z.number().min(0).max(4),
      english: z.strictObject({
        ielts: z.number().min(0).max(9).multipleOf(0.5),
        toeic: z.number().int().min(10).max(990),
      }),
      localLanguage: z
        .strictObject({ language: text, level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]) })
        .nullable(),
    }),
    stay: z.strictObject({
      duration: z.enum([
        "One semester",
        "Full academic year",
        "One semester or full academic year",
      ]),
      period: text,
    }),
    extraFeesEurPerYear: euros,
  }),
  contentReviewed: z.boolean(),
});

export type Destination = z.infer<typeof destinationSchema>;
