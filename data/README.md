# Data

- `universities.csv`: the destination dataset, described below.
- `rule-configurations/standard.json`: the standard rule configuration, in the format described in [Rules engine](../docs/technical/rules-engine.md).

## Destination dataset

`universities.csv` holds the 100 partner destinations: 100 real universities in 44 countries on all six inhabited continents (Africa 3, Asia 31, Europe 38, North America 19, Oceania 3, South America 6). The universities are real; the partnerships, places, thresholds, periods and fees are fictional.

Encoding is UTF-8, comma-separated, with one header row. Lists inside a cell are separated by a semicolon followed by a space, and multiple source URLs by a space.

### Columns

| Column | Nature | Content and source |
|---|---|---|
| `id`, `slug` | Technical | Stable row number (sorted by continent, country, name) and URL slug |
| `name`, `city`, `country`, `country_code`, `continent` | Real | English name and location; `country_code` is ISO 3166-1 alpha-3. Source: `identity_source` (Wikidata) |
| `latitude`, `longitude` | Real | WGS 84. Source: `coordinates_source` (Wikidata P625, or OpenStreetMap when Wikidata has none) |
| `website`, `wikidata_id`, `identity_source` | Real | Official website (Wikidata P856) and the Wikidata item |
| `description`, `fields_taught`, `teaching_languages`, `local_life` | Real, written by the team | Short original text based on `description_sources` (English Wikipedia article and official website) |
| `cost_housing_eur`, `cost_food_eur`, `cost_transport_eur`, `cost_monthly_total_eur` | Real, sourced estimate | Monthly student budget in euros, see [Cost of living method](#cost-of-living-method). Sources: `cost_sources` |
| `cost_city_band` | Real | `large` (city population of 1 million or more, Wikidata P1082) or `regional` |
| `campus_photo_*`, `city_photo_*` | Real | Wikimedia Commons file: `url` (1600 px rendition), `page` (file page with full credits), `author`, `license`, `license_url` (empty for public domain), `alt` (alternative text) |
| `seats` | Fictional | Places offered to the school's students |
| `min_gpa` | Fictional | Minimum GPA on a 4.0 scale |
| `min_english_ielts`, `min_english_toeic` | Fictional | Minimum English level, IELTS band and its TOEIC equivalent (5.0 = 550, 5.5 = 650, 6.0 = 750, 6.5 = 820, 7.0 = 880) |
| `min_local_language_level` | Fictional | CEFR level required when courses are not taught in English (Spanish, Portuguese, French: B2; Catalan: B1) |
| `stay_duration`, `stay_period` | Fictional | One semester, full academic year, or either; southern-hemisphere destinations follow a February start |
| `extra_fees_eur_per_year` | Fictional | Fee charged by the host on top of the home tuition; 0 for most exchange agreements |
| `selectivity_tier` | Fictional | 1 (open) to 5 (highly selective); drives the other fictional fields |
| `content_reviewed` | Workflow | `no` until a team member has checked the row against its sources |

### Fictional attributes

Each university gets a selectivity tier based on its international reputation. The other fictional fields come from that tier with a fixed random seed per university (`pmi-destinations-v1-<wikidata_id>`), so the dataset is reproducible and stays consistent: selective universities have fewer places and higher thresholds.

| Tier | Seats | Minimum GPA | Minimum IELTS (English-taught) |
|---|---|---|---|
| 5 | 3–6 | 3.4–3.7 | 7.0 |
| 4 | 5–9 | 3.0–3.3 | 6.5 |
| 3 | 8–13 | 2.7–2.9 | 6.0 |
| 2 | 10–16 | 2.4–2.6 | 5.5 |
| 1 | 13–22 | 2.0–2.3 | 5.0 |

If courses are not mainly taught in English, the IELTS threshold is 0.5 lower and a local-language level is required instead. There are 1,107 seats in total for 1,000 students, so the most popular destinations stay oversubscribed.

### Cost of living method

Automated collection from Numbeo is forbidden by its terms of use, so the estimate combines two open sources:

1. **Baseline:** the Campus France "Students' living expenses" sheet (update May 2026), using the midpoint of each range. For a large city: housing 725 € (private student residence, Paris), food 235 €, transport 90.80 €. For a regional city: 475 €, 190 € and 30 €.
2. **Country adjustment:** World Bank ICP 2021 price level indices (World = 100) for "Actual housing, water, electricity, gas and other fuels" (9060000), "Food" (1101100) and "Transport services" (1107300). For each item, value = baseline × index(country) / index(France), rounded to 5 €.

Known limits: the adjustment is national, not per city, and the indices date from 2021. Housing in very expensive cities (San Francisco, Los Angeles, Dublin) is therefore underestimated. The figures are indicative and labelled as estimates in the interface.

### Photos

All photos come from Wikimedia Commons under a free licence (CC BY, CC BY-SA, CC0 or public domain). Every row credits the author and the licence, and links to the file page. No photo was taken from a search engine or a university website, and no logo is used. Show the author and the licence next to each photo, as the licences require.

### Before release

- Every row has `content_reviewed = no`. Each text and teaching language must be checked against its source by a team member, as required by the AI rules of the project subject.
- A few photos are weak and could be replaced: the Laurea and Manipal city photos, and the Chinese University of Hong Kong, Shenzhen campus photo (a gate sign).
