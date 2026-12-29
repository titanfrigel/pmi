CREATE TABLE "assignment_inputs" (
	"hash" text PRIMARY KEY NOT NULL,
	"document" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assignment_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"configuration_version_id" uuid NOT NULL,
	"input_hash" text NOT NULL,
	"algorithm" text NOT NULL,
	"engine_version" integer NOT NULL,
	"assignments" jsonb NOT NULL,
	"metrics" jsonb NOT NULL,
	"result_hash" text NOT NULL,
	"duration_ms" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignment_runs_algorithm_check" CHECK ("assignment_runs"."algorithm" in ('gale-shapley', 'boston'))
);
--> statement-breakpoint
CREATE TABLE "rule_configuration_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"configuration_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"document" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rule_configuration_versions_configuration_id_version_unique" UNIQUE("configuration_id","version")
);
--> statement-breakpoint
CREATE TABLE "rule_configurations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assignment_runs" ADD CONSTRAINT "assignment_runs_configuration_version_id_rule_configuration_versions_id_fk" FOREIGN KEY ("configuration_version_id") REFERENCES "public"."rule_configuration_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignment_runs" ADD CONSTRAINT "assignment_runs_input_hash_assignment_inputs_hash_fk" FOREIGN KEY ("input_hash") REFERENCES "public"."assignment_inputs"("hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule_configuration_versions" ADD CONSTRAINT "rule_configuration_versions_configuration_id_rule_configurations_id_fk" FOREIGN KEY ("configuration_id") REFERENCES "public"."rule_configurations"("id") ON DELETE no action ON UPDATE no action;