import type { AssignmentInput, AssignmentResult, RuleConfiguration } from "@pmi/domain";
import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const ruleConfigurations = pgTable("rule_configurations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

// The three tables below are immutable: triggers refuse updates and deletes (migration 0001).

export const ruleConfigurationVersions = pgTable(
  "rule_configuration_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    configurationId: uuid("configuration_id")
      .notNull()
      .references(() => ruleConfigurations.id),
    version: integer("version").notNull(),
    document: jsonb("document").$type<RuleConfiguration>().notNull(),
    createdAt: createdAt(),
  },
  (table) => [unique().on(table.configurationId, table.version)],
);

export const assignmentInputs = pgTable("assignment_inputs", {
  hash: text("hash").primaryKey(),
  document: jsonb("document").$type<AssignmentInput>().notNull(),
  createdAt: createdAt(),
});

export const assignmentRuns = pgTable(
  "assignment_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    configurationVersionId: uuid("configuration_version_id")
      .notNull()
      .references(() => ruleConfigurationVersions.id),
    inputHash: text("input_hash")
      .notNull()
      .references(() => assignmentInputs.hash),
    algorithm: text("algorithm", { enum: ["gale-shapley", "boston"] }).notNull(),
    engineVersion: integer("engine_version").notNull(),
    assignments: jsonb("assignments").$type<AssignmentResult["assignments"]>().notNull(),
    metrics: jsonb("metrics").$type<AssignmentResult["metrics"]>().notNull(),
    resultHash: text("result_hash").notNull(),
    durationMs: doublePrecision("duration_ms").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    check("assignment_runs_algorithm_check", sql`${table.algorithm} in ('gale-shapley', 'boston')`),
  ],
);
