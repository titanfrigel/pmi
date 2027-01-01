import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createAccountStore } from "./adapters/persistence/accounts.ts";
import type { Database, PoolOptions } from "./adapters/persistence/database.ts";
import { createDestinationStore } from "./adapters/persistence/destination-store.ts";
import { buildApp } from "./app.ts";
import type { AppConfig } from "./config.ts";
import { rootCause } from "./root-cause.ts";

export type StartupDependencies = {
  config: AppConfig;
  runMigrations(url: string, options: PoolOptions): Promise<void>;
  createDatabase(url: string, options: PoolOptions): Database;
  importDestinations(db: Database["db"]): Promise<void>;
  createDemoAccounts(db: Database["db"], password: string): Promise<void>;
  exit(code: number): never;
  log: { error(message: string, error?: unknown): void; warn(message: string): void };
};

const databaseHint = "Is the database running? `pnpm dev` starts it in Docker.";

/** Host, port and database name of a PostgreSQL URL, without its credentials. */
export function describeDatabase(url: string): string {
  const parsed = new URL(url);
  return `${parsed.hostname}:${parsed.port || "5432"}${parsed.pathname}`;
}

/** The innermost cause's message: drizzle wraps driver errors in a "Failed query" error. */
function messageOf(error: unknown): string {
  const cause = rootCause(error);
  if (cause instanceof z.ZodError) return z.prettifyError(cause);
  return cause instanceof Error ? cause.message : String(cause);
}

/** Applies migrations, loads the destinations and starts listening; exits if the migrations or the import fail. */
export async function start(deps: StartupDependencies): Promise<FastifyInstance> {
  const { config, log } = deps;
  const target = describeDatabase(config.databaseUrl);
  const poolOptions: PoolOptions = {
    onIdleClientError: (error) =>
      log.warn(`PostgreSQL at ${target} closed an idle connection (${error.message}).`),
  };

  try {
    await deps.runMigrations(config.databaseUrl, poolOptions);
  } catch (error) {
    log.error(
      `Startup failed while applying database migrations to PostgreSQL at ${target} (${messageOf(error)}). ${databaseHint}`,
      error,
    );
    return deps.exit(1);
  }

  const database = deps.createDatabase(config.databaseUrl, poolOptions);
  try {
    await deps.importDestinations(database.db);
    await deps.createDemoAccounts(database.db, config.demoPassword);
  } catch (error) {
    log.error(
      `Startup failed while loading data/destinations.json or the demo accounts into PostgreSQL at ${target} (${messageOf(error)}).`,
    );
    return deps.exit(1);
  }

  const app = await buildApp({
    config,
    readiness: database.readiness,
    destinations: createDestinationStore(database.db),
    accounts: createAccountStore(database.db),
  });
  app.addHook("onClose", () => database.close());

  await app.listen({ port: config.port, host: config.host });
  return app;
}
