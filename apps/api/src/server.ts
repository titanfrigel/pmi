import { createDatabase } from "./adapters/persistence/database.ts";
import { runMigrations } from "./adapters/persistence/migrate.ts";
import { buildApp } from "./app.ts";
import { type AppConfig, ConfigError, loadConfig } from "./config.ts";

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

async function main(): Promise<void> {
  const config = readConfig();
  try {
    await runMigrations(config.databaseUrl);
  } catch (error) {
    console.error("Startup failed while applying database migrations:", error);
    process.exit(1);
  }
  const database = createDatabase(config.databaseUrl);
  const app = await buildApp({ config, readiness: database.readiness });
  app.addHook("onClose", () => database.close());
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => void app.close());
  }
  await app.listen({ port: config.port, host: config.host });
}

await main();
