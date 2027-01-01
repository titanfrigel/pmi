import { createDemoAccounts } from "./adapters/persistence/accounts.ts";
import { createDatabase } from "./adapters/persistence/database.ts";
import { importDestinations } from "./adapters/persistence/destination-store.ts";
import { runMigrations } from "./adapters/persistence/migrate.ts";
import { type AppConfig, ConfigError, loadConfig } from "./config.ts";
import { start } from "./startup.ts";

function readConfig(): AppConfig {
  try {
    return loadConfig(process.env);
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

const app = await start({
  config: readConfig(),
  runMigrations,
  createDatabase,
  importDestinations,
  createDemoAccounts,
  exit: (code) => process.exit(code),
  log: { error: console.error, warn: console.warn },
});
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => void app.close());
}
