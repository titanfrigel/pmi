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

## Accounts and sessions

```mermaid
erDiagram
  users ||--o{ accounts : "signs in with"
  users ||--o{ sessions : "opens"
```

[Better Auth](https://www.better-auth.com/docs/concepts/database) reads and writes these tables ([ADR 0005](../adr/0005-authentication.md)). Deleting a user deletes their accounts and sessions. Every table also has `id` (uuid, primary key), `created_at` and `updated_at` (timestamptz).

### `users`

| Field | Type | Meaning |
|---|---|---|
| `name` | text | Name shown in the apps |
| `email` | text | Sign-in email, in lower case; unique |
| `email_verified` | boolean | Not used: no email is sent |
| `image` | text | Not used |
| `role` | user_role | `student` or `admin`; only the server sets it |

### `accounts`

One row for each way a user signs in. Today that is a password only.

| Field | Type | Meaning |
|---|---|---|
| `user_id` | uuid | The user it belongs to |
| `provider_id` | text | `credential` for a password |
| `account_id` | text | The user's id, for a password |
| `password` | text | scrypt hash and its salt |
| `access_token`, `refresh_token`, `id_token`, `scope` | text | Not used: for sign-in through another service |
| `access_token_expires_at`, `refresh_token_expires_at` | timestamptz | Not used |

### `sessions`

Signing out deletes the row, so the cookie stops working at once.

| Field | Type | Meaning |
|---|---|---|
| `user_id` | uuid | The signed-in user |
| `token` | text | Random value that the session cookie carries, signed; unique |
| `expires_at` | timestamptz | End of the session, 7 days after sign-in |
| `ip_address`, `user_agent` | text | Client address and browser at sign-in |

### `verifications`

Short-lived codes for email checks and password resets. Better Auth requires the table; nothing writes to it today.

| Field | Type | Meaning |
|---|---|---|
| `identifier` | text | What the code is for |
| `value` | text | The code |
| `expires_at` | timestamptz | End of validity |
