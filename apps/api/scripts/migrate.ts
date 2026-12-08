import { runMigrations } from "../src/adapters/persistence/migrate.ts";
import { loadConfig } from "../src/config.ts";

await runMigrations(loadConfig(process.env).databaseUrl, {
  onIdleClientError: (error) =>
    console.warn("PostgreSQL closed an idle connection:", error.message),
});
console.log("migrations: up to date");
