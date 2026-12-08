import { runMigrations } from "../src/adapters/persistence/migrate.js";
import { loadConfig } from "../src/config.js";

await runMigrations(loadConfig(process.env).databaseUrl);
console.log("migrations: up to date");
