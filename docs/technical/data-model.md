# Data model

The PostgreSQL tables, their fields and their meaning. The definitions are in `apps/api/src/adapters/persistence/schema`, and the migrations in `apps/api/drizzle`. The API applies pending migrations when it starts.

## Destinations

### `destinations`

The partner destinations of the catalogue. At each start the API makes the table match `data/destinations.json`, and it does not start if the file is invalid.

| Field | Type | Meaning |
|---|---|---|
| `id` | integer | Primary key: the `id` of the record |
| `document` | jsonb | The whole record, with the fields described in [`data/README.md`](https://github.com/titanfrigel/pmi/blob/dev/data/README.md#fields) |

## Rule configurations and assignment runs

```mermaid
erDiagram
  rule_configurations ||--|{ rule_configuration_versions : "has"
  rule_configuration_versions ||--o{ assignment_runs : "scores"
  assignment_inputs ||--|{ assignment_runs : "feeds"
```

A run can always be explained and computed again: it refers to one configuration version and one copy of its input, and neither can change ([ADR 0017](../adr/0017-destination-dependent-ranking-and-run-snapshots.md)).

### Immutability

Database triggers refuse to update or delete any row of `rule_configuration_versions`, `assignment_inputs` and `assignment_runs`. Changing a configuration creates its next version.

### `rule_configurations`

| Field | Type | Meaning |
|---|---|---|
| `id` | uuid | Primary key |
| `name` | text | Name chosen by the administration |
| `created_at` | timestamptz | Creation date |

### `rule_configuration_versions`

| Field | Type | Meaning |
|---|---|---|
| `id` | uuid | Primary key |
| `configuration_id` | uuid | The configuration it belongs to |
| `version` | integer | 1, 2, 3 and so on in each configuration; unique with `configuration_id` |
| `document` | jsonb | The rules, in the [configuration format](rules-engine.md#configuration-format) |
| `created_at` | timestamptz | Creation date |

### `assignment_inputs`

The students and destinations as a run used them. Runs on the same input share one row.

| Field | Type | Meaning |
|---|---|---|
| `hash` | text | Primary key: SHA-256 of the document in canonical JSON |
| `document` | jsonb | `cohort` (id, seed, students with attributes and wishes) and `destinations` (id, seats, requirements, tags), sorted by id |
| `created_at` | timestamptz | Date of the first run on this input |

### `assignment_runs`

| Field | Type | Meaning |
|---|---|---|
| `id` | uuid | Primary key |
| `configuration_version_id` | uuid | The rules used |
| `input_hash` | text | The input used |
| `algorithm` | text | `gale-shapley` or `boston` |
| `engine_version` | integer | Version of the engine's code; it is raised when a code change alters results |
| `assignments` | jsonb | For each student: destination or null, rank of the wish obtained, and the reason for each missed wish |
| `metrics` | jsonb | Counts: `students`, `firstWish`, `unassigned`, `wishRankSum`, `blockingPairs` |
| `result_hash` | text | SHA-256 of the assignments and metrics in canonical JSON |
| `duration_ms` | double precision | Time to score, rank, assign and measure, without database access |
| `created_at` | timestamptz | Date of the run |

The score breakdown of each wish is not stored. It is computed again from the input and the configuration version.
