import { describe, expect, it } from "vitest";
import { createDatabase } from "./database.js";
import { runMigrations } from "./migrate.js";

const url = process.env.DATABASE_URL;

describe.skipIf(url === undefined)("database (integration)", () => {
  it("applies migrations idempotently", async () => {
    await expect(runMigrations(url as string)).resolves.toBeUndefined();
    await expect(runMigrations(url as string)).resolves.toBeUndefined();
  });

  it("answers the readiness check", async () => {
    const database = createDatabase(url as string);
    try {
      await expect(database.readiness.check()).resolves.toBeUndefined();
    } finally {
      await database.close();
    }
  });
});
