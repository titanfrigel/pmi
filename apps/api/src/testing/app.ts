import { buildApp } from "../app.js";
import type { ReadinessProbe } from "../application/ports/readiness.js";
import type { AppConfig } from "../config.js";

const testConfig: AppConfig = {
  nodeEnv: "test",
  port: 0,
  host: "127.0.0.1",
  databaseUrl: "postgres://u:p@localhost:5432/pmi",
  logLevel: "fatal",
  webDistDir: undefined,
};

const healthyProbe: ReadinessProbe = { check: async () => {} };

export function buildTestApp(readiness: ReadinessProbe = healthyProbe) {
  return buildApp({ config: testConfig, readiness });
}
