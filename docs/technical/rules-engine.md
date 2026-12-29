# Rules engine

The rules engine turns a student's results into a score for each destination they wished, checks the elimination thresholds, and ranks the applicants of each destination. The administration changes the rules through a configuration document, without a developer.

The code is in `packages/domain/src/rules`. It is pure: the same input and configuration always give the same result. The choices behind it are in [ADR 0011](../adr/0011-rules-engine-representation.md) and [ADR 0017](../adr/0017-destination-dependent-ranking-and-run-snapshots.md).

## Inputs

Every attribute of a student is a number, keyed by criterion:

| Attribute | Scale |
|---|---|
| `gpa` | 0 to 4 |
| `english` | IELTS band; a TOEIC score is converted before it reaches the engine |
| `extracurricular` | 0 to 100 |
| `absences` | Number of absences |
| `language.spanish` and other local languages | CEFR level as a number: 0 for none, A1 = 1, A2 = 2, B1 = 3, B2 = 4, C1 = 5, C2 = 6 |

A destination has requirements on the same criteria (for example `gpa: 3`) and tags that bonuses can use (for example `teachingLanguage: ["Spanish"]`).

## Configuration format

A configuration is one JSON document. The complete standard one is `data/rule-configurations/standard.json` in the repository. This shorter example is commented; the comments are not allowed in a real document.

```jsonc
{
  "formatVersion": 1,
  "criteria": [
    {
      "key": "gpa",                             // the student attribute it reads
      "label": "GPA",                           // the name shown to people
      "scale": { "zeroAt": 0, "hundredAt": 4 }, // raw values worth 0 and 100
      "default": 0,                             // used when the student has no value
      "weight": 50,                             // share in the score, 0 to 100
      "threshold": 2                            // optional: below 2, not eligible anywhere
    },
    {
      "key": "absences",
      "label": "Absences",
      "scale": { "zeroAt": 20, "hundredAt": 0 }, // zeroAt is higher: fewer is better
      "default": 0,
      "weight": 0,                               // not scored, but still a threshold
      "threshold": 30                            // above 30, not eligible anywhere
    },
    {
      "key": "language.spanish",
      "label": "Spanish level",
      "scale": { "zeroAt": 0, "hundredAt": 6 },
      "default": 0,
      "weight": 0
    }
  ],
  "bonuses": [
    {
      "key": "speaks-spanish",
      "label": "C1 Spanish where courses are taught in Spanish",
      "points": 5,                               // added when every condition holds
      "when": [
        { "type": "student", "criterion": "language.spanish", "atLeast": 5 },
        { "type": "destination", "tag": "teachingLanguage", "includes": "Spanish" }
      ]
    }
  ],
  "tieBreaks": ["gpa"]                           // compared in order when scores are equal
}
```

| Field | Rule |
|---|---|
| `formatVersion` | Always 1 |
| `criteria[].key`, `bonuses[].key` | Unique; lowercase letters, digits, dots and hyphens, starting with a letter |
| `criteria[].label`, `bonuses[].label` | 1 to 100 characters |
| `criteria` | At least one |
| `criteria[].scale` | `zeroAt` and `hundredAt` must differ |
| `criteria[].default` | Required, on the raw scale |
| `criteria[].weight` | A whole number from 0 to 100. At least one criterion has a positive weight; weights need not add up to 100 |
| `criteria[].threshold` | Optional limit on the raw value; a value equal to the limit passes |
| `bonuses[].points` | A whole number from 1 to 100 |
| `bonuses[].when[]` | At least one condition. A `student` condition refers to an existing criterion and compares its raw value |
| `tieBreaks[]` | Existing criteria, each listed once |

Unknown fields are refused. An invalid configuration is never stored; the error gives the path of each problem, for example `criteria.1.key`. Types, ranges and unknown fields are checked first, then references and duplicates.

### Choose a bonus level

- **Ask for more than the destination requires.** Every eligible applicant already meets the destination's requirement, so a bonus at that level or below gives them all the same points and changes no ranking. Destinations taught in Spanish, French or Portuguese usually require B2, so the standard bonuses start at C1.
- **A bonus only rewards high values.** A `student` condition has a minimum (`atLeast`) and no maximum. On a criterion where fewer is better, such as absences, a bonus would reward the wrong students. Give the criterion a weight instead.

## From results to a score

1. **Normalise.** Each raw value is placed on its scale in a straight line, from 0 to 100, and cut at both ends.
2. **Average.** The score is the average of the normalised values, weighted by the criteria's weights.
3. **Add bonuses.** Every bonus whose conditions all hold adds its points. The total may exceed 100.

With the standard configuration, for a student with a GPA of 3, an IELTS band of 6.5 and an extracurricular score of 60:

| Criterion | Value | Scale | Normalised | Weight | Contribution |
|---|---|---|---|---|---|
| GPA | 3 | 0 to 4 | 75 | 50 | 37.5 |
| English | 6.5 | 4 to 9 | 50 | 30 | 15 |
| Extracurricular | 60 | 0 to 100 | 60 | 20 | 12 |
| **Score** | | | | | **64.5** |

If the student also has a C1 level in Spanish, they score 69.5 at a destination that teaches in Spanish, and still 64.5 elsewhere.

Normalised values and scores are stored as whole thousandths of a point (64.5 is `64500`), so comparisons are exact.

## Thresholds

Both the configuration and the destination can set a limit on a criterion. The stricter one applies: the higher limit when higher is better, the lower one when lower is better. A student who fails a threshold keeps a full score breakdown but is never ranked for that destination.

A destination requirement on a criterion that the configuration does not declare is an error. It is never ignored.

## Ranking

Each destination ranks its eligible applicants by:

1. score, highest first;
2. the raw values of the `tieBreaks` criteria, in order, best first;
3. a draw: the SHA-256 of the cohort's seed and the student's id, lowest first.

The draw is the same at every destination, and adding a student to the cohort does not change the order of the others.

## Add a criterion

No code changes. For example, to value a personal project marked out of 20:

1. Create a new version of the configuration with one more entry in `criteria`:

   ```json
   {
     "key": "personal-project",
     "label": "Personal project",
     "scale": { "zeroAt": 0, "hundredAt": 20 },
     "default": 0,
     "weight": 10
   }
   ```

2. Give the students who have a mark the attribute `personal-project`. The others get the default.

Weights are relative, so the new criterion lowers the share of the others: here GPA goes from 50 out of 100 to 50 out of 110.
