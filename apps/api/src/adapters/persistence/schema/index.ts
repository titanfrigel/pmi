// Drizzle table definitions. Feature changes add tables here and generate a migration with `pnpm db:generate`.
export {
  assignmentInputs,
  assignmentRuns,
  ruleConfigurations,
  ruleConfigurationVersions,
} from "./assignment.ts";
export { destinations } from "./destination.ts";
