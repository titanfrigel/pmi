import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Database } from "./adapters/persistence/database.ts";
import type { AppConfig } from "./config.ts";
import { describeDatabase, type StartupDependencies, start } from "./startup.ts";

const config: AppConfig = {
  nodeEnv: "test",
  port: 0,
  host: "127.0.0.1",
  databaseUrl: "postgres://pmi:secret@db.example:6543/pmi",
  logLevel: "fatal",
  webDistDir: undefined,
};

function fakeDatabase(check: () => Promise<void>): Database {
  return { db: {} as Database["db"], readiness: { check }, close: async () => {} };
}

class ExitCalled extends Error {}

function dependencies(overrides: Partial<StartupDependencies> = {}) {
  const log = { error: vi.fn(), warn: vi.fn() };
  const deps: StartupDependencies = {
    config,
    runMigrations: async () => {},
    createDatabase: () => fakeDatabase(async () => {}),
    exit: (code) => {
      throw new ExitCalled(`exit ${code}`);
    },
    log,
    ...overrides,
  };
  return { deps, log };
}

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe("describeDatabase", () => {
  it("names host, port and database without credentials", () => {
    expect(describeDatabase("postgres://pmi:secret@db.example:6543/pmi")).toBe(
      "db.example:6543/pmi",
    );
  });

  it("uses the default PostgreSQL port", () => {
    expect(describeDatabase("postgresql://u:p@localhost/pmi")).toBe("localhost:5432/pmi");
  });
});

describe("start", () => {
  it("exits with status 1 when migrations fail, naming the database and the cause", async () => {
    const failure = new Error("Failed query: CREATE SCHEMA", {
      cause: new Error("connect ECONNREFUSED"),
    });
    const { deps, log } = dependencies({ runMigrations: async () => Promise.reject(failure) });

    await expect(start(deps)).rejects.toThrow("exit 1");
    expect(log.error).toHaveBeenCalledWith(
      "Startup failed while applying database migrations to PostgreSQL at db.example:6543/pmi (connect ECONNREFUSED). Is the database running? `pnpm dev` starts it in Docker.",
      failure,
    );
  });

  it("warns, naming the database, when it is unreachable at startup, and still listens", async () => {
    const { deps, log } = dependencies({
      createDatabase: () => fakeDatabase(async () => Promise.reject(new Error("ECONNREFUSED"))),
    });

    app = await start(deps);

    expect(app.server.listening).toBe(true);
    expect(log.warn).toHaveBeenCalledWith(
      "PostgreSQL at db.example:6543/pmi is unreachable (ECONNREFUSED); /api/health/ready answers 503 until it is. Is the database running? `pnpm dev` starts it in Docker.",
    );
    expect(log.error).not.toHaveBeenCalled();
  });

  it("reports the underlying cause of a wrapped query error", async () => {
    const wrapped = new Error("Failed query: select 1\nparams: ", {
      cause: new Error("connect ECONNREFUSED 127.0.0.1:1"),
    });
    const { deps, log } = dependencies({
      createDatabase: () => fakeDatabase(async () => Promise.reject(wrapped)),
    });

    app = await start(deps);

    expect(log.warn).toHaveBeenCalledWith(
      expect.stringContaining("is unreachable (connect ECONNREFUSED 127.0.0.1:1);"),
    );
  });

  it("reports idle connection errors as warnings naming the database", async () => {
    let reportIdleError: ((error: Error) => void) | undefined;
    const { deps, log } = dependencies({
      createDatabase: (_url, options) => {
        reportIdleError = options.onIdleClientError;
        return fakeDatabase(async () => {});
      },
    });

    app = await start(deps);
    reportIdleError?.(new Error("terminating connection"));

    expect(log.warn).toHaveBeenCalledWith(
      "PostgreSQL at db.example:6543/pmi closed an idle connection (terminating connection).",
    );
  });

  it("does not warn when the database answers", async () => {
    const { deps, log } = dependencies();

    app = await start(deps);

    expect(log.warn).not.toHaveBeenCalled();
  });
});
