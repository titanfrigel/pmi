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
};

const healthyProbe: ReadinessProbe = { check: async () => {} };

export function buildTestApp(
  readiness: ReadinessProbe = healthyProbe,
  overrides: Partial<AppConfig> = {},
  destinations: AppDependencies["destinations"] = { list: async () => [] },
) {
  return buildApp({ config: { ...testConfig, ...overrides }, readiness, destinations });
}
