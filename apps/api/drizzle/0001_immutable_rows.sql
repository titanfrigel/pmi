CREATE FUNCTION "refuse_change"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% rows are immutable', TG_TABLE_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "rule_configuration_versions_immutable" BEFORE UPDATE OR DELETE ON "rule_configuration_versions" FOR EACH ROW EXECUTE FUNCTION "refuse_change"();
--> statement-breakpoint
CREATE TRIGGER "assignment_inputs_immutable" BEFORE UPDATE OR DELETE ON "assignment_inputs" FOR EACH ROW EXECUTE FUNCTION "refuse_change"();
--> statement-breakpoint
CREATE TRIGGER "assignment_runs_immutable" BEFORE UPDATE OR DELETE ON "assignment_runs" FOR EACH ROW EXECUTE FUNCTION "refuse_change"();
