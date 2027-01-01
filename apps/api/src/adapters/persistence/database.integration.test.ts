import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createDatabase } from "./database.ts";
import { runMigrations } from "./migrate.ts";

const url = process.env.DATABASE_URL;
const poolOptions = { onIdleClientError: () => {} };
// A fixture migration in its own schema, so the test never touches the real migrations' records.
const probe = {
  migrationsFolder: fileURLToPath(new URL("./testing/probe-migrations", import.meta.url)),
  migrationsSchema: "migration_probe",
};

describe.skipIf(url === undefined)("database (integration)", () => {
  afterAll(async () => {
    const database = createDatabase(url as string, poolOptions);
    try {
      await database.db.execute(sql`drop schema if exists migration_probe cascade`);
    } finally {
      await database.close();
    }
  });

  it("applies migrations once, even when two instances start together", async () => {
    await Promise.all([
      runMigrations(url as string, poolOptions, probe),
      runMigrations(url as string, poolOptions, probe),
    ]);

    const database = createDatabase(url as string, poolOptions);
    try {
      const applied = await database.db.execute(
        sql`select count(*)::int as count from migration_probe.__drizzle_migrations`,
      );
      expect(applied.rows[0]).toEqual({ count: 1 });
      const table = await database.db.execute(
        sql`select to_regclass('migration_probe.probe')::text as name`,
      );
      expect(table.rows[0]).toEqual({ name: "migration_probe.probe" });
    } finally {
      await database.close();
    }
  });

  it("rejects when the database is unreachable", async () => {
    await expect(
      runMigrations("postgres://pmi:pmi@127.0.0.1:1/pmi", poolOptions, probe),
    ).rejects.toThrow();
  });

  it("answers the readiness check", async () => {
    const database = createDatabase(url as string, poolOptions);
    try {
      await expect(database.readiness.check()).resolves.toBeUndefined();
    } finally {
      await database.close();
    }
  });
});
