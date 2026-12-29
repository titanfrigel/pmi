import type { FastifyInstance } from "fastify";
import type { Database, PoolOptions } from "./adapters/persistence/database.ts";
import { buildApp } from "./app.ts";
import type { AppConfig } from "./config.ts";

export type StartupDependencies = {
  config: AppConfig;
  runMigrations(url: string, options: PoolOptions): Promise<void>;
  createDatabase(url: string, options: PoolOptions): Database;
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
  if (!(error instanceof Error)) return String(error);
  return error.cause === undefined ? error.message : messageOf(error.cause);
}

/** Applies migrations, connects to the database and starts listening; exits if migrations fail. */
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
  const app = await buildApp({ config, readiness: database.readiness });
  app.addHook("onClose", () => database.close());

  try {
    await database.readiness.check();
  } catch (error) {
    log.warn(
      `PostgreSQL at ${target} is unreachable (${messageOf(error)}); /api/health/ready answers 503 until it is. ${databaseHint}`,
    );
  }

  await app.listen({ port: config.port, host: config.host });
  return app;
}
