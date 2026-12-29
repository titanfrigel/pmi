# Data

- `destinations.json`: the destination dataset, described below.
- `rule-configurations/standard.json`: the standard rule configuration, in the format described in [Rules engine](../docs/technical/rules-engine.md).

## Destination dataset

`destinations.json` holds the 100 partner destinations: 100 real universities in 44 countries on all six inhabited continents (Africa 3, Asia 31, Europe 38, North America 19, Oceania 3, South America 6). The universities are real; the partnerships, places, thresholds, periods and fees are fictional.

The file is a JSON array with one object per destination, sorted by `id`. The Zod schema in [`apps/api/src/contracts/destination.ts`](../apps/api/src/contracts/destination.ts) defines the format, and a test next to it checks the whole file, including the rules below. Every field is always present; `null` marks a value that does not apply.

### Fields

Everything inside `fictional` is invented for the project. Everything else is real and sourced, except the technical and workflow fields.

| Field | Nature | Content and source |
|---|---|---|
| `id`, `slug` | Technical | Stable number (sorted by continent, country, name) and URL slug |
| `name`, `wikidataId`, `website` | Real | English name, Wikidata item and official website (Wikidata P856). Source: `sources.identity` (Wikidata) |
| `location.city`, `.country`, `.countryCode`, `.continent` | Real | `countryCode` is ISO 3166-1 alpha-3. Source: `sources.identity` |
| `location.latitude`, `.longitude` | Real | WGS 84. Source: `sources.coordinates` (Wikidata P625, or OpenStreetMap or English Wikipedia when Wikidata has none) |
| `description`, `fieldsTaught`, `teachingLanguages`, `localLife` | Real, written by the team | Short original text and lists based on `sources.description` (English Wikipedia article and official website) |
| `costOfLiving.housingEur`, `.foodEur`, `.transportEur`, `.monthlyTotalEur` | Real, sourced estimate | Monthly student budget in euros, see [Cost of living method](#cost-of-living-method). Sources: `sources.costOfLiving` |
| `costOfLiving.cityBand` | Real | `large` (city population of 1 million or more, Wikidata P1082) or `regional` |
| `photos.campus`, `photos.city` | Real | Wikimedia Commons file: `url` (image), `page` (file page with full credits), `author`, `license`, `licenseUrl` (`null` when the licence has no reference text), `alt` (alternative text) |
| `sources` | Real | Source URLs: `identity`, `coordinates`, `description` (list), `costOfLiving` (list) |
| `fictional.selectivityTier` | Fictional | 1 (open) to 5 (highly selective); drives the other fictional fields |
| `fictional.seats` | Fictional | Places offered to the school's students |
| `fictional.requirements.gpa` | Fictional | Minimum GPA on a 4.0 scale |
| `fictional.requirements.english` | Fictional | Minimum English level: `ielts` band and its `toeic` equivalent (5.0 = 550, 5.5 = 650, 6.0 = 750, 6.5 = 820, 7.0 = 880) |
| `fictional.requirements.localLanguage` | Fictional | `language` and minimum CEFR `level`, or `null` when none is required (Spanish, Portuguese, French: B2; Catalan: B1) |
| `fictional.stay` | Fictional | `duration` (one semester, full academic year, or either) and `period`; southern-hemisphere destinations follow a February start |
| `fictional.extraFeesEurPerYear` | Fictional | Fee charged by the host on top of the home tuition; 0 for most exchange agreements |
| `contentReviewed` | Workflow | `false` until a team member has checked the record against its sources |

### Fictional attributes

Each university gets a selectivity tier based on its international reputation. The other fictional fields come from that tier with a fixed random seed per university (`pmi-destinations-v1-<wikidata_id>`), so the dataset is reproducible and stays consistent: selective universities have fewer places and higher thresholds.

| Tier | Seats | Minimum GPA | Minimum IELTS (English-taught) |
|---|---|---|---|
| 5 | 3–6 | 3.4–3.7 | 7.0 |
| 4 | 5–9 | 3.0–3.3 | 6.5 |
| 3 | 8–13 | 2.7–2.9 | 6.0 |
| 2 | 10–16 | 2.4–2.6 | 5.5 |
| 1 | 13–22 | 2.0–2.3 | 5.0 |

18 destinations that teach mainly in Spanish, French, Portuguese or Catalan also require a level in that language. When English is not a teaching language at all, the IELTS threshold is 0.5 lower, with a minimum of 5.0. There are 1,107 seats in total for 1,000 students, so the most popular destinations stay oversubscribed.

### Cost of living method

Automated collection from Numbeo is forbidden by its terms of use, so the estimate combines two open sources:

1. **Baseline:** the Campus France "Students' living expenses" sheet (update May 2026), using the midpoint of each range. For a large city: housing 725 € (private student residence, Paris), food 235 €, transport 90.80 €. For a regional city: 475 €, 190 € and 30 €.
2. **Country adjustment:** World Bank ICP 2021 price level indices (World = 100) for "Actual housing, water, electricity, gas and other fuels" (9060000), "Food" (1101100) and "Transport services" (1107300). For each item, value = baseline × index(country) / index(France), rounded to 5 €.

Known limits: the adjustment is national, not per city, and the indices date from 2021. Housing in very expensive cities (San Francisco, Los Angeles, Dublin) is therefore underestimated. The figures are indicative and labelled as estimates in the interface.

### Photos

All photos come from Wikimedia Commons under a free licence: CC BY, CC BY-SA, CC0, public domain, Free Art License (FAL), KOGL Type 1, or the Commons "Attribution" and "Copyrighted free use" terms. Every record credits the author and the licence, and links to the file page. No photo was taken from a search engine or a university website, and no logo is used. Show the author and the licence next to each photo, as the licences require.

### Before release

- Every record has `contentReviewed` set to `false`. Each text and teaching language must be checked against its source by a team member, as required by the AI rules of the project subject.
- A few photos are weak and could be replaced: the Laurea and Manipal city photos, and the Chinese University of Hong Kong, Shenzhen campus photo (a gate sign).
