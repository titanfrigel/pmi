import { drizzle } from "drizzle-orm/node-postgres";
import { createAccountStore } from "../adapters/persistence/accounts.ts";
import { type AppDependencies, buildApp } from "../app.ts";
import type { ReadinessProbe } from "../application/ports/readiness.ts";
import type { AppConfig } from "../config.ts";

const testConfig: AppConfig = {
  nodeEnv: "test",
  port: 0,
  host: "127.0.0.1",
  databaseUrl: "postgres://u:p@localhost:5432/pmi",
  logLevel: "fatal",
  webDistDir: undefined,
  authSecret: "only-for-tests-only-for-tests-only-for-tests",
  authUrl: "http://localhost:5173",
  demoPassword: "only-for-tests",
};

const healthyProbe: ReadinessProbe = { check: async () => {} };

export function buildTestApp(
  readiness: ReadinessProbe = healthyProbe,
  overrides: Partial<AppConfig> = {},
  dependencies: Partial<AppDependencies> = {},
) {
  return buildApp({
    config: { ...testConfig, ...overrides },
    readiness,
    destinations: { list: async () => [] },
    accounts: createAccountStore(drizzle.mock()),
    ...dependencies,
  });
}
