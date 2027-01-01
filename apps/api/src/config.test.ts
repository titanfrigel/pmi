import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./config.ts";

const required = {
  DATABASE_URL: "postgres://u:p@localhost:5432/pmi",
  BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
  BETTER_AUTH_URL: "http://localhost:5173",
  DEMO_PASSWORD: "only-for-tests",
};

describe("loadConfig", () => {
  it("applies defaults", () => {
    expect(loadConfig(required)).toMatchObject({
      nodeEnv: "development",
      port: 3000,
      host: "0.0.0.0",
      logLevel: "info",
      webDistDir: undefined,
    });
  });

  it("reads every variable", () => {
    expect(
      loadConfig({
        NODE_ENV: "production",
        PORT: "8080",
        HOST: "127.0.0.1",
        DATABASE_URL: "postgres://u:p@db:5432/pmi",
        LOG_LEVEL: "warn",
        WEB_DIST_DIR: "/srv/web",
        BETTER_AUTH_SECRET: required.BETTER_AUTH_SECRET,
        BETTER_AUTH_URL: "https://pmi.example",
        DEMO_PASSWORD: "only-for-tests",
      }),
    ).toEqual({
      nodeEnv: "production",
      port: 8080,
      host: "127.0.0.1",
      databaseUrl: "postgres://u:p@db:5432/pmi",
      logLevel: "warn",
      webDistDir: "/srv/web",
      authSecret: required.BETTER_AUTH_SECRET,
      authUrl: "https://pmi.example",
      demoPassword: "only-for-tests",
    });
  });

  it("names every invalid variable", () => {
    const error = (() => {
      try {
        loadConfig({ PORT: "abc" });
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(ConfigError);
    expect((error as ConfigError).message).toContain("DATABASE_URL");
    expect((error as ConfigError).message).toContain("PORT");
    expect((error as ConfigError).message).toContain("BETTER_AUTH_SECRET");
    expect((error as ConfigError).message).toContain("BETTER_AUTH_URL");
  });
});
