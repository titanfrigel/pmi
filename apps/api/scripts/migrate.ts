import { runMigrations } from "../src/adapters/persistence/migrate.ts";
import { loadConfig } from "../src/config.ts";

await runMigrations(loadConfig(process.env).databaseUrl);
console.log("migrations: up to date");
